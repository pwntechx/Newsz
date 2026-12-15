# Webtoon reader (three.js)

[![Live demo](https://img.shields.io/badge/live-demo-7c5cff)](https://pwntechx.github.io/webtoon-reader/) ![MIT](https://img.shields.io/badge/license-MIT-green) ![No build step](https://img.shields.io/badge/build-none-blue) ![Stars](https://img.shields.io/github/stars/pwntechx/webtoon-reader?style=social)

<p align="center"><a href="https://pwntechx.github.io/webtoon-reader/"><img src="docs/demo.webp" alt="Auto-read gliding panel to panel" width="640"></a></p>

A free, drop-in reader for vertical comics (webtoons, manhwa, long strips). Pages are textured planes under an orthographic camera, so you get smooth zoom, pan and a **cinematic auto-read** that glides from panel to panel.

**Live demo:** https://pwntechx.github.io/webtoon-reader/ · **Full episode it was built for:** [Return to Zero](https://pwntechx.github.io/Newsz/returntozero/)

## Features
- Scroll, drag with inertia, pinch and ctrl+wheel zoom, double-click zoom, keyboard shortcuts (press `?`)
- Auto-read: glides panel to panel and holds longer where there's more text; panels too small to read on a phone are swept at a readable zoom; any drag pauses it
- Built for weak devices: frames are drawn only while something moves, and only pages near the view hold GPU textures
- Scrubber, page list, remembers where you stopped, optional trailer video above page 1
- Falls back to a plain image strip without WebGL. No build step, no dependencies beyond the bundled three.js

## Use it for your comic
Click **Use this template** at the top of this page to get your own copy, then:

1. Put your pages in `pages/` named `01.jpg`, `02.jpg`, … (all the same size).
2. Edit `book.json`: title, page count, page size, page titles, optional trailer and back link.
3. Optional, for panel-by-panel auto-read: `python3 tools/panels.py pages beats.json` (needs Pillow). Without `beats.json` the auto-read still works, one page at a time.
4. Serve the folder with any static host (GitHub Pages works). Locally: `python3 -m http.server`, then open http://localhost:8000.

### book.json
| key | meaning |
|---|---|
| `title`, `subtitle` | shown in the top bar, loader and end card |
| `pages`, `pageWidth`, `pageHeight` | page count and pixel size |
| `pagePattern`, `pad` | file names: `"pages/{n}.jpg"` with `{n}` zero-padded to `pad` digits |
| `titles` | optional list of page titles (page list and scrubber) |
| `trailer`, `trailerPoster`, `trailerLabel` | optional 16:9 video shown above page 1 |
| `credit`, `endText` | small credit line, and the end-card text |
| `back` | optional `{ "href", "label" }` link in the top bar and end card |
| `gap` | optional gap between pages in pixels (default 26) |

## Notes
- 30 pages at 1120×2240 is ~400 MB of textures with mipmaps, which is why pages far from the view are released. If you have many pages and want them all resident, consider KTX2 compressed textures.
- Reading speed: `[` and `]` change it; the auto-read is a guide, not a timer, so tap or drag any time.

## Like it?
A ⭐ helps other comic makers find it. Built something with it? Open an issue with a link and it may be featured here.

## Licence
The reader code is MIT (see `LICENSE`). three.js is MIT (`vendor/LICENSE-three.txt`). The sample comic pages are **not** MIT: see `pages/NOTICE.md`.
