#!/bin/sh
# Transcodes the masters into web video.
#   In-engine captures (Pan_1..4) come from "Descensus Assets"          -> SRC
#   Cinematic clips from the trailer come from its clips folder        -> CINE
# Run from the project root:
#   sh scripts/build-video.sh                 (everything)
#   sh scripts/build-video.sh hero harrowing  (only some stages: hero, harrowing, lightning, trailer, press)
#   SRC=/path/to/masters CINE=/path/to/clips sh scripts/build-video.sh trailer
#
# Quality: the loops are the largest moving pictures on the page, so they get real bitrate.
# They were about 1.4 Mbps and blocky in the dark. They load after the page has painted,
# behind a poster, so the weight does not delay first paint.
set -e

SRC="${SRC:-../Descensus Assets}"
CINE="${CINE:-$SRC/trailer-clips}"
OUT="public/media"
TMP="$(mktemp -d)"
mkdir -p "$OUT"
STAGES="${*:-hero harrowing lightning trailer press}"
want () { case " $STAGES " in *" $1 "*) return 0 ;; *) return 1 ;; esac; }

encode_set () { # $1 master, $2 name, $3 height, $4 av1 crf, $5 vp9 crf, $6 h264 crf, $7 h264 maxrate, $8 svtav1 params (optional)
  ffmpeg -v error -y -i "$1" -vf "scale=-2:$3:flags=lanczos" -an \
    -c:v libsvtav1 -preset 4 -crf "$4" -g 300 ${8:+-svtav1-params "$8"} -pix_fmt yuv420p10le "$OUT/$2-$3.av1.webm"
  ffmpeg -v error -y -i "$1" -vf "scale=-2:$3:flags=lanczos" -an \
    -c:v libvpx-vp9 -crf "$5" -b:v 0 -row-mt 1 -deadline good -cpu-used 2 -g 300 -pix_fmt yuv420p "$OUT/$2-$3.vp9.webm"
  ffmpeg -v error -y -i "$1" -vf "scale=-2:$3:flags=lanczos" -an \
    -c:v libx264 -preset slow -profile:v high -crf "$6" -maxrate "$7" -bufsize "$7" -g 300 \
    -pix_fmt yuv420p -movflags +faststart "$OUT/$2-$3.h264.mp4"
}

# ---------------------------------------------------------------------------
# Hero: Pan_2 (in-engine), the Abyss with the burning leaves. The pan doesn't return to its
# start, so the seam is a 1.5s dissolve: drop the first 1.5s, then crossfade the tail into it.
# The last frame of the loop is the first frame of the loop, and the poster is that frame.
# ---------------------------------------------------------------------------
if want hero; then
  HERO_SRC="$SRC/Pan_2(1).mp4"
  [ -f "$HERO_SRC" ] || HERO_SRC="$SRC/Pan_2.mp4"
  SEAM=1.5
  LEN=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$HERO_SRC")
  OFFSET=$(echo "$LEN - $SEAM - $SEAM" | bc -l)

  ffmpeg -v error -y -i "$HERO_SRC" -filter_complex "\
    [0:v]fps=30,scale=2560:1440:flags=lanczos,split[a][b];\
    [a]trim=start=$SEAM,setpts=PTS-STARTPTS[main];\
    [b]trim=end=$SEAM,setpts=PTS-STARTPTS[head];\
    [main][head]xfade=transition=fade:duration=$SEAM:offset=$OFFSET,format=yuv420p10le[v]" \
    -map "[v]" -an -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p10le "$TMP/hero-master.mkv"

  encode_set "$TMP/hero-master.mkv" hero 1440 24 26 21 9M
  encode_set "$TMP/hero-master.mkv" hero 1080 26 28 21 6M
  encode_set "$TMP/hero-master.mkv" hero 720 28 30 22 3M
  ffmpeg -v error -y -i "$TMP/hero-master.mkv" -update 1 -frames:v 1 -pix_fmt rgb24 scripts/.hero-poster.png
fi

# ---------------------------------------------------------------------------
# The Harrowing: Pan_1 (in-engine), the torch-lit passage. The capture is 60 fps, so it plays
# at half speed with every frame real (no interpolation): a slow walk past the torch.
# It starts and ends in the dark, which hides the 1.5s dissolve seam.
# ---------------------------------------------------------------------------
if want harrowing; then
  H_IN=0.3
  H_OUT=4.4
  H_SEAM=1.5
  H_LEN=$(echo "($H_OUT - $H_IN) * 2" | bc -l)
  H_OFFSET=$(echo "$H_LEN - $H_SEAM - $H_SEAM" | bc -l)
  ffmpeg -v error -y -i "$SRC/Pan_1.mp4" -filter_complex "\
    [0:v]trim=start=$H_IN:end=$H_OUT,setpts=2*(PTS-STARTPTS),fps=30,scale=2560:1440:flags=lanczos,split[a][b];\
    [a]trim=start=$H_SEAM,setpts=PTS-STARTPTS[main];\
    [b]trim=end=$H_SEAM,setpts=PTS-STARTPTS[head];\
    [main][head]xfade=transition=fade:duration=$H_SEAM:offset=$H_OFFSET,format=yuv420p10le[v]" \
    -map "[v]" -an -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p10le "$TMP/harrowing-master.mkv"

  encode_set "$TMP/harrowing-master.mkv" harrowing 1440 26 28 21 8M
  encode_set "$TMP/harrowing-master.mkv" harrowing 1080 28 30 22 5M
  encode_set "$TMP/harrowing-master.mkv" harrowing 720 30 32 23 2500k
  # Poster: the torch in full view, the frame the section is composed around.
  ffmpeg -v error -y -ss 2.6 -i "$TMP/harrowing-master.mkv" -update 1 -frames:v 1 -pix_fmt rgb24 scripts/.harrowing-poster.png
fi

# ---------------------------------------------------------------------------
# Corvus, his second line: the lightning scroll. Two shots from the trailer (cinematic), cut as the trailer
# cuts them: he raises the sword and lightning gathers on the blade (2560x1440), then the bolt lands among
# the goat demons (1920x1080, enlarged here so both shots sit in one file). 24 fps, every frame as shot.
# The loop's last half second dissolves back into its first frame, the moment before he raises the sword;
# the page starts the clip there each time the line comes on stage.
# The poster is not that first frame but the sword raised with lightning on it: it is the picture that
# stands in for the clip where video does not play.
# ---------------------------------------------------------------------------
if want lightning; then
  L_CAST_OUT=3.25
  L_STRIKE_IN=0.17
  L_STRIKE_OUT=3.6
  L_SEAM=0.5
  ffmpeg -v error -y -i "$CINE/cast_minimax_h3_t1.mp4" -i "$CINE/strike_seedance_2_5_t1.mp4" -filter_complex "\
    [0:v]trim=end=$L_CAST_OUT,setpts=PTS-STARTPTS,fps=24,scale=2560:1440:flags=lanczos,setsar=1,format=yuv420p10le[cast];\
    [1:v]trim=start=$L_STRIKE_IN:end=$L_STRIKE_OUT,setpts=PTS-STARTPTS,fps=24,scale=2560:1440:flags=lanczos,setsar=1,format=yuv420p10le[strike];\
    [cast][strike]concat=n=2:v=1:a=0[v]" \
    -map "[v]" -an -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p10le "$TMP/lightning-cut.mkv"
  L_LEN=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$TMP/lightning-cut.mkv")
  L_OFFSET=$(echo "$L_LEN - $L_SEAM - $L_SEAM" | bc -l)
  ffmpeg -v error -y -i "$TMP/lightning-cut.mkv" -filter_complex "\
    [0:v]split[a][b];\
    [a]trim=start=$L_SEAM,setpts=PTS-STARTPTS[main];\
    [b]trim=end=$L_SEAM,setpts=PTS-STARTPTS[head];\
    [main][head]xfade=transition=fade:duration=$L_SEAM:offset=$L_OFFSET,format=yuv420p10le[v]" \
    -map "[v]" -an -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p10le "$TMP/lightning-master.mkv"

  encode_set "$TMP/lightning-master.mkv" lightning 1440 26 28 21 9M
  encode_set "$TMP/lightning-master.mkv" lightning 1080 28 30 21 6M
  encode_set "$TMP/lightning-master.mkv" lightning 720 30 32 22 3M
  ffmpeg -v error -y -ss 2.25 -i "$CINE/cast_minimax_h3_t1.mp4" -update 1 -frames:v 1 -pix_fmt rgb24 scripts/.lightning-poster.png
fi

# ---------------------------------------------------------------------------
# Trailer placeholder: the storm over Golgotha from the trailer's opening (cinematic), until
# there is a YouTube ID. The clip is 5s at 24 fps; it is slowed to half speed with motion
# interpolation (the picture is slow cloud, which interpolates cleanly) and closed with a
# 1.5s dissolve seam. 1920x1080 source, never enlarged.
# The clip is a near-black sky, so it gets a luma lift (gamma 1.3) to read inside the frame,
# and fine grain: without grain the encoders flatten the dark gradients into patches. AV1
# stores the grain as film-grain parameters, so it costs almost nothing there.
# ---------------------------------------------------------------------------
if want trailer; then
  T_SEAM=1.5
  ffmpeg -v error -y -i "$CINE/ov4_dark_seedance_2_5_t1.mp4" \
    -vf "minterpolate=fps=48:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,setpts=2*PTS,fps=24,format=yuv420p10le" \
    -an -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p10le "$TMP/trailer-slow.mkv"
  T_LEN=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$TMP/trailer-slow.mkv")
  T_OFFSET=$(echo "$T_LEN - $T_SEAM - $T_SEAM" | bc -l)
  ffmpeg -v error -y -i "$TMP/trailer-slow.mkv" -filter_complex "\
    [0:v]split[a][b];\
    [a]trim=start=$T_SEAM,setpts=PTS-STARTPTS[main];\
    [b]trim=end=$T_SEAM,setpts=PTS-STARTPTS[head];\
    [main][head]xfade=transition=fade:duration=$T_SEAM:offset=$T_OFFSET[loop];\
    [loop]lutyuv=y='pow((clipval-minval)/(maxval-minval)\,1/1.3)*(maxval-minval)+minval'[lit];\
    color=c=0x828282:s=1920x1080:r=24,format=yuv420p,noise=c0s=6:c0f=t+u,format=yuv420p10le[grain];\
    [lit][grain]blend=c0_mode=grainmerge:c1_mode=normal:c2_mode=normal:shortest=1,format=yuv420p10le[v]" \
    -map "[v]" -an -c:v libx264 -preset veryfast -crf 6 -pix_fmt yuv420p10le "$TMP/trailer-master.mkv"

  # VP9 has no grain synthesis and smooths grain away at the loops' usual settings, so it gets more.
  encode_set "$TMP/trailer-master.mkv" trailer 1080 20 22 20 5M film-grain=8
  encode_set "$TMP/trailer-master.mkv" trailer 720 22 20 21 2500k film-grain=8
  ffmpeg -v error -y -i "$TMP/trailer-master.mkv" -update 1 -frames:v 1 -pix_fmt rgb24 scripts/.trailer-poster.png
fi

# Press kit: the unused flythrough, as-is but web-sized.
if want press; then
  ffmpeg -v error -y -i "$SRC/Pan_1.mp4" -vf "fps=30,scale=-2:1080:flags=lanczos" -an \
    -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart public/press/descensus-flythrough-1080p.mp4
fi

rm -rf "$TMP"
ls -la "$OUT"
