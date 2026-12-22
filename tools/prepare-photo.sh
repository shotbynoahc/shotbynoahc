#!/usr/bin/env bash
# Make web-size copies of a photo.
#   tools/prepare-photo.sh <source.jpg> <id>
# Creates media/photos/<id>.jpg (up to 2400px) and media/thumbs/<id>.jpg (480px). Commit both.
set -euo pipefail
src="$1"; id="$2"
cd "$(dirname "$0")/.."
mkdir -p media/photos media/thumbs
# Never enlarge: cap at the photo's own long side
long=$(sips -g pixelWidth -g pixelHeight "$src" | awk '/pixel/{if($2>m)m=$2}END{print m}')
full=$(( long < 2400 ? long : 2400 ))
sips -Z "$full" -s format jpeg -s formatOptions 82 "$src" --out "media/photos/$id.jpg" >/dev/null
sips -Z 480  -s format jpeg -s formatOptions 78 "$src" --out "media/thumbs/$id.jpg" >/dev/null
w=$(sips -g pixelWidth  "media/photos/$id.jpg" | awk '/pixelWidth/{print $2}')
h=$(sips -g pixelHeight "media/photos/$id.jpg" | awk '/pixelHeight/{print $2}')
echo "Done. Add to WORK in script.js:"
echo "  { id: \"$id\", kind: \"photo\", w: $w, h: $h, title: \"…\", meta: \"…\", alt: \"describe the photo\" },"
