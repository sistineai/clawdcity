# Squeeze Your Kegels

A neon rhythm game for pelvic floor exercises. Open `index.html` in a browser; there is no build step.

- `engine.js`: levels (`LEVELS`), on-screen lines (`BANNERS`), the synthesised soundtrack and all drawing
- `index.html`: menu, input, scoring
- `songs.js`: charts timed to forty of TikTok's official 60-second sounds (dust, alive, gimme, hammer, push, sally, low, billie, beatit, hottogo, jam, smooth, pressure, yeah, hips, queen, ice, apt, tiger, espresso, pony, murder, levitate, september, shutup, wannabe, thousand, everybody, romance, callme, takeon, girls, party, single, believe, feeling, startnow, macarena, footloose, mambo; yeahhard and jamhard are hard modes)
- `render-video.js`: renders a 1080x1920 video laid out clear of TikTok's buttons, `node render-video.js [chill|steady|savage|song] [out.mp4]` (needs Playwright and ffmpeg). Song videos are silent: add the sound in TikTok, starting from its beginning
- `logo/`: wordmark logo and square icon, each as SVG and PNG

The built-in music is original; no commercial audio is included. The font is Barlow Condensed (SIL OFL, see `fonts/LICENSE`).

## Breathing videos

`breathe.js` draws two slow breathing videos and makes their sound: `sleep` (4 in, 7 hold, 8 out, fading to black) and `calm` (double inhale, long sigh out, loops). No lives or scores. The rest (`worship`, `goodness`, `oceans`, `waymaker`, `jireh`, `reasons`, `beautiful`, `need`, `gratitude`, `grace`, `piano`, `nuvole`, `river`, `clair` and `itiswell`) are the same idea timed to real songs (Great Are You Lord by Casting Crowns, Goodness of God by CeCe Winans, Oceans by Hillsong UNITED, Way Maker by Leeland, Jireh by Elevation Worship & Maverick City, 10,000 Reasons by Matt Redman, What A Beautiful Name by Hillsong Worship, Lord, I Need You by Matt Maher, Gratitude by Brandon Lake, Amazing Grace by Chris Tomlin, It Is Well by Bethel Music, Nuvole Bianche by Einaudi, River Flows in You by Yiruma, Clair de Lune by Debussy, and Satie's Gymnopédie No. 1); they come out silent, for adding the TikTok sound in the app.

Render one with `node render-breathing.js [sleep|calm|worship|goodness|oceans|waymaker|jireh|reasons|beautiful|need|gratitude|grace|piano|nuvole|river|clair|itiswell] out.mp4`.
