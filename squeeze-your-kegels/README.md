# Squeeze Your Kegels

A neon rhythm game for pelvic floor exercises. Open `index.html` in a browser; there is no build step.

- `engine.js`: levels (`LEVELS`), on-screen lines (`BANNERS`), the synthesised soundtrack and all drawing
- `index.html`: menu, input, scoring
- `render-video.js`: renders the 1080x1920 follow-along video, `node render-video.js [chill|steady|savage] [out.mp4]` (needs Playwright and ffmpeg)
- `logo/`: wordmark logo and square icon, each as SVG and PNG

The music is original. The font is Barlow Condensed (SIL OFL, see `fonts/LICENSE`).
