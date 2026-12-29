# Squeeze Your Kegels

A neon rhythm game for pelvic floor exercises. Open `index.html` in a browser; there is no build step.

- `engine.js`: levels (`LEVELS`), on-screen lines (`BANNERS`), the synthesised soundtrack and all drawing
- `index.html`: menu, input, scoring
- `songs.js`: charts timed to nine of TikTok's official 60-second sounds (dust, alive, gimme, hammer, push, sally, low, billie, beatit)
- `render-video.js`: renders a 1080x1920 video laid out clear of TikTok's buttons, `node render-video.js [chill|steady|savage|song] [out.mp4]` (needs Playwright and ffmpeg). Song videos are silent: add the sound in TikTok, starting from its beginning
- `logo/`: wordmark logo and square icon, each as SVG and PNG

The built-in music is original; no commercial audio is included. The font is Barlow Condensed (SIL OFL, see `fonts/LICENSE`).

## Breathing videos

`breathe.js` draws two slow breathing videos and makes their sound: `sleep` (4 in, 7 hold, 8 out, fading to black) and `calm` (double inhale, long sigh out, loops). No lives or scores.

Render one with `node render-breathing.js [sleep|calm] out.mp4`.
