#!/bin/sh
# Transcodes the in-engine captures in "Descensus Assets" into web loops.
# Run from the project root: sh scripts/build-video.sh
set -e

SRC="${SRC:-../Descensus Assets}"
OUT="public/media"
TMP="$(mktemp -d)"
mkdir -p "$OUT"

# ---------------------------------------------------------------------------
# Hero: Pan_2. The pan doesn't return to its start, so the seam is a 1.5s
# dissolve: drop the first 1.5s, then crossfade the tail into it. The last
# frame of the loop is the first frame of the loop.
# ---------------------------------------------------------------------------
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

encode_set () { # $1 master, $2 name, $3 height, $4 av1 crf, $5 vp9 crf, $6 h264 crf, $7 h264 maxrate
  ffmpeg -v error -y -i "$1" -vf "scale=-2:$3:flags=lanczos" -an \
    -c:v libsvtav1 -preset 4 -crf "$4" -g 300 -pix_fmt yuv420p10le "$OUT/$2-$3.av1.webm"
  ffmpeg -v error -y -i "$1" -vf "scale=-2:$3:flags=lanczos" -an \
    -c:v libvpx-vp9 -crf "$5" -b:v 0 -row-mt 1 -deadline good -cpu-used 2 -g 300 -pix_fmt yuv420p "$OUT/$2-$3.vp9.webm"
  ffmpeg -v error -y -i "$1" -vf "scale=-2:$3:flags=lanczos" -an \
    -c:v libx264 -preset slow -profile:v high -crf "$6" -maxrate "$7" -bufsize "$7" -g 300 \
    -pix_fmt yuv420p -movflags +faststart "$OUT/$2-$3.h264.mp4"
}

encode_set "$TMP/hero-master.mkv" hero 1440 31 31 25 4M
encode_set "$TMP/hero-master.mkv" hero 1080 33 33 25 3M

# Poster = first frame of the loop, so the swap from image to video is invisible.
ffmpeg -v error -y -i "$TMP/hero-master.mkv" -frames:v 1 -pix_fmt rgb24 "$TMP/hero-poster.png"
cp "$TMP/hero-poster.png" scripts/.hero-poster.png

# ---------------------------------------------------------------------------
# Trailer placeholder: Pan_3, cut at 5.35s (before the whip into the candles),
# with a 0.8s dissolve seam.
# ---------------------------------------------------------------------------
T_END=5.35
T_SEAM=0.8
T_OFFSET=$(echo "$T_END - $T_SEAM - $T_SEAM" | bc -l)
ffmpeg -v error -y -i "$SRC/Pan_3.mp4" -filter_complex "\
  [0:v]fps=30,trim=end=$T_END,scale=1920:1080:flags=lanczos,split[a][b];\
  [a]trim=start=$T_SEAM,setpts=PTS-STARTPTS[main];\
  [b]trim=end=$T_SEAM,setpts=PTS-STARTPTS[head];\
  [main][head]xfade=transition=fade:duration=$T_SEAM:offset=$T_OFFSET,format=yuv420p10le[v]" \
  -map "[v]" -an -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p10le "$TMP/trailer-master.mkv"

encode_set "$TMP/trailer-master.mkv" trailer 1080 42 40 26 3M
encode_set "$TMP/trailer-master.mkv" trailer 720 42 40 26 2M
ffmpeg -v error -y -i "$TMP/trailer-master.mkv" -frames:v 1 -pix_fmt rgb24 scripts/.trailer-poster.png

# Press kit: the unused flythrough, as-is but web-sized.
ffmpeg -v error -y -i "$SRC/Pan_1.mp4" -vf "fps=30,scale=-2:1080:flags=lanczos" -an \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart public/press/descensus-flythrough-1080p.mp4

rm -rf "$TMP"
ls -la "$OUT"
