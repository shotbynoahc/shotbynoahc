#!/usr/bin/env bash
# Make everything the site needs from one video.
#   tools/prepare-video.sh <source.mp4> <id> [preview-start-seconds] [preview-length-seconds]
# Example:
#   tools/prepare-video.sh ~/Movies/tokyo.mov tokyo 4 8
# Creates:
#   media/previews/<id>.mp4        small square loop for the orbit circle (commit this)
#   media/posters/<id>.jpg         still for the lightbox                (commit this)
#   media/posters/<id>-square.jpg  still for the circle / index          (commit this)
#   media-upload/<id>-1080.mp4     full video, max 1080p → upload to R2  (not committed)
set -euo pipefail
src="$1"; id="$2"; ss="${3:-0}"; len="${4:-8}"
cd "$(dirname "$0")/.."
mkdir -p media/previews media/posters media-upload
sq="crop='min(iw,ih)':'min(iw,ih)',scale=400:400"
ffmpeg -nostdin -v error -y -ss "$ss" -t "$len" -i "$src" -an -vf "$sq,fps=24" \
  -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -profile:v main -movflags +faststart "media/previews/$id.mp4"
ffmpeg -nostdin -v error -y -ss "$ss" -i "$src" -frames:v 1 -vf "$sq" -q:v 4 "media/posters/$id-square.jpg"
ffmpeg -nostdin -v error -y -ss "$ss" -i "$src" -frames:v 1 \
  -vf "scale='if(gt(iw,ih),1280,-2)':'if(gt(iw,ih),-2,1280)'" -q:v 4 "media/posters/$id.jpg"
ffmpeg -nostdin -v error -y -i "$src" \
  -vf "scale='if(gt(iw,ih),min(1920,iw),-2)':'if(gt(iw,ih),-2,min(1920,ih))'" \
  -c:v libx264 -preset slow -crf 23 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -profile:v high \
  -c:a aac -b:a 128k -movflags +faststart "media-upload/$id-1080.mp4"
dims=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "media-upload/$id-1080.mp4")
echo "Done. Upload media-upload/$id-1080.mp4 to R2, then add to WORK in script.js:"
echo "  { id: \"$id\", kind: \"video\", w: ${dims%x*}, h: ${dims#*x}, title: \"…\", meta: \"…\" },"
