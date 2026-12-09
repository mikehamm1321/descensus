#!/bin/sh
# Transcodes the masters into web video.
#   In-engine captures (Pan_1..4) come from "Descensus Assets"          -> SRC
#   Cinematic clips from the trailer's opening come from its clips folder -> CINE
# Run from the project root:
#   sh scripts/build-video.sh                 (everything)
#   sh scripts/build-video.sh rift lava       (only some stages: rift, lava, trailer, press)
#   SRC=/path/to/masters CINE=/path/to/clips sh scripts/build-video.sh rift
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
STAGES="${*:-rift lava trailer press}"
want () { case " $STAGES " in *" $1 "*) return 0 ;; *) return 1 ;; esac; }

encode_set () { # $1 master, $2 name, $3 height, $4 av1 crf, $5 vp9 crf, $6 h264 crf, $7 h264 maxrate
  ffmpeg -v error -y -i "$1" -vf "scale=-2:$3:flags=lanczos" -an \
    -c:v libsvtav1 -preset 4 -crf "$4" -g 300 -pix_fmt yuv420p10le "$OUT/$2-$3.av1.webm"
  ffmpeg -v error -y -i "$1" -vf "scale=-2:$3:flags=lanczos" -an \
    -c:v libvpx-vp9 -crf "$5" -b:v 0 -row-mt 1 -deadline good -cpu-used 2 -g 300 -pix_fmt yuv420p "$OUT/$2-$3.vp9.webm"
  ffmpeg -v error -y -i "$1" -vf "scale=-2:$3:flags=lanczos" -an \
    -c:v libx264 -preset slow -profile:v high -crf "$6" -maxrate "$7" -bufsize "$7" -g 300 \
    -pix_fmt yuv420p -movflags +faststart "$OUT/$2-$3.h264.mp4"
}

# ---------------------------------------------------------------------------
# Hero: the rift (cinematic). He walks to the rim and opens His arms; the film plays once
# and rests on its last frame, so there is no loop seam. Two stills come out of it:
# the first frame is the poster (the film starts from exactly that picture, so nothing jumps),
# the last frame is what visitors who ask for less motion see instead.
# The clip is 1920x1080; it is never enlarged here.
# ---------------------------------------------------------------------------
if want rift; then
  ffmpeg -v error -y -i "$CINE/ov14_ld_a_seedance_2_5_t1.mp4" -vf "fps=24,format=yuv420p10le" \
    -an -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p10le "$TMP/rift-master.mkv"
  encode_set "$TMP/rift-master.mkv" rift 1080 24 27 20 8M
  encode_set "$TMP/rift-master.mkv" rift 720 26 29 21 4M
  ffmpeg -v error -y -i "$TMP/rift-master.mkv" -update 1 -frames:v 1 -pix_fmt rgb24 scripts/.hero-poster.png
  ffmpeg -v error -y -sseof -0.2 -i "$TMP/rift-master.mkv" -update 1 -pix_fmt rgb24 scripts/.hero-end.png
fi

# ---------------------------------------------------------------------------
# Lava: Pan_2 (in-engine). The pan doesn't return to its start, so the seam is a 1.5s
# dissolve: drop the first 1.5s, then crossfade the tail into it. The last
# frame of the loop is the first frame of the loop.
# ---------------------------------------------------------------------------
if want lava; then
  LAVA_SRC="$SRC/Pan_2(1).mp4"
  [ -f "$LAVA_SRC" ] || LAVA_SRC="$SRC/Pan_2.mp4"
  SEAM=1.5
  LEN=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$LAVA_SRC")
  OFFSET=$(echo "$LEN - $SEAM - $SEAM" | bc -l)

  ffmpeg -v error -y -i "$LAVA_SRC" -filter_complex "\
    [0:v]fps=30,scale=2560:1440:flags=lanczos,split[a][b];\
    [a]trim=start=$SEAM,setpts=PTS-STARTPTS[main];\
    [b]trim=end=$SEAM,setpts=PTS-STARTPTS[head];\
    [main][head]xfade=transition=fade:duration=$SEAM:offset=$OFFSET,format=yuv420p10le[v]" \
    -map "[v]" -an -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p10le "$TMP/lava-master.mkv"

  encode_set "$TMP/lava-master.mkv" lava 1440 24 26 21 9M
  encode_set "$TMP/lava-master.mkv" lava 1080 26 28 21 6M
  encode_set "$TMP/lava-master.mkv" lava 720 28 30 22 3M
  ffmpeg -v error -y -i "$TMP/lava-master.mkv" -update 1 -frames:v 1 -pix_fmt rgb24 scripts/.lava-poster.png
fi

# ---------------------------------------------------------------------------
# Trailer placeholder: Pan_3, cut at 5.35s (before the whip into the candles),
# with a 0.8s dissolve seam.
# ---------------------------------------------------------------------------
if want trailer; then
  T_END=5.35
  T_SEAM=0.8
  T_OFFSET=$(echo "$T_END - $T_SEAM - $T_SEAM" | bc -l)
  ffmpeg -v error -y -i "$SRC/Pan_3.mp4" -filter_complex "\
    [0:v]fps=30,trim=end=$T_END,scale=1920:1080:flags=lanczos,split[a][b];\
    [a]trim=start=$T_SEAM,setpts=PTS-STARTPTS[main];\
    [b]trim=end=$T_SEAM,setpts=PTS-STARTPTS[head];\
    [main][head]xfade=transition=fade:duration=$T_SEAM:offset=$T_OFFSET,format=yuv420p10le[v]" \
    -map "[v]" -an -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p10le "$TMP/trailer-master.mkv"

  encode_set "$TMP/trailer-master.mkv" trailer 1080 28 30 22 6M
  encode_set "$TMP/trailer-master.mkv" trailer 720 28 30 22 3500k
  ffmpeg -v error -y -i "$TMP/trailer-master.mkv" -frames:v 1 -pix_fmt rgb24 scripts/.trailer-poster.png
fi

# Press kit: the unused flythrough, as-is but web-sized.
if want press; then
  ffmpeg -v error -y -i "$SRC/Pan_1.mp4" -vf "fps=30,scale=-2:1080:flags=lanczos" -an \
    -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart public/press/descensus-flythrough-1080p.mp4
fi

rm -rf "$TMP"
ls -la "$OUT"
