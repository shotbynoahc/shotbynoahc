# Media guide

How the portfolio's photos and videos are organized, and how to add new work.

## How it works

Each piece has a small version for the orbiting circles and a full version for the lightbox.

| What | Where | Size |
|---|---|---|
| Circle preview loop (video) | `media/previews/<id>.mp4` (in this repo) | under 250 KB each |
| Circle / index still | `media/posters/<id>-square.jpg` or `media/thumbs/<id>.jpg` | about 10–60 KB |
| Lightbox still (video poster) | `media/posters/<id>.jpg` | about 50–100 KB |
| Full photo | `media/photos/<id>.jpg` (2400px) | about 0.5–1 MB |
| Full video, max 1080p | Cloudflare R2: `<id>-1080.mp4` | about 1–18 MB |

The page loads only the small versions. Full files load when someone opens a piece.

The list of work, with titles and captions, is `WORK` at the top of `script.js`.

## Add a video

```bash
tools/prepare-video.sh ~/Movies/my-clip.mov myclip 4 8
```

The two numbers are where the circle preview starts and how many seconds it loops.
Pick a moment without black frames or title text.

1. Upload `media-upload/myclip-1080.mp4` to the R2 bucket (Cloudflare dashboard → R2 → bucket → Upload).
2. Paste the line the script prints into `WORK` in `script.js` and fill in the title and caption.
3. Commit the new files in `media/`. `media-upload/` is git-ignored on purpose.

## Add a photo

```bash
tools/prepare-photo.sh ~/Pictures/DSC01234.JPG rooftop
```

Paste the printed line into `WORK` and write a short `alt` description of the photo.

Both scripts need `ffmpeg` (`brew install ffmpeg`). The photo script uses macOS's built-in `sips`.

## R2 files

Current host: `https://pub-f4efca3819cf426cbe600154c2454832.r2.dev`. It's set once, as `MEDIA_HOST` in `script.js`.

The `r2.dev` address is rate-limited and meant for testing. Connect a custom domain such as
`media.shotbynoahc.com` (R2 → bucket → Settings → Custom Domains), then change `MEDIA_HOST`.

### Files in the bucket

| Piece | File | Size |
|---|---|---|
| James Turrell Skyspace | `skybox-1080.mp4` | 3.9 MB |
| Unagi & Nigiri | `unagi-1080.mp4` | 17.6 MB |
| New York Streets | `nyc-1080.mp4` | 4.0 MB |
| Name in Motion | `logo-1080.mp4` | 1.2 MB |
| Kyoto Monkey Park | `monkey-1080.mp4` | 15.9 MB |

The site expects each video at `<MEDIA_HOST>/<id>-1080.mp4`, so keep the names exactly like this.
Upload a new video before adding it to `WORK`, or its lightbox will show only the poster.
