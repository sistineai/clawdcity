// Renders the vertical follow-along video, laid out clear of TikTok's buttons: node render-video.js [level or song] [out.mp4]
// Levels (chill, steady, savage) get the original soundtrack. Songs (see songs.js) come out silent, 59.9 s long,
// to pair with the official sound in TikTok.
// Needs playwright (with Chromium) and ffmpeg. Frames are drawn from the beat, so timing is exact.
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const level = process.argv[2] || 'steady', out = process.argv[3] || `kegels-${level}.mp4`, FPS = 30, JOBS = Math.min(6, os.cpus().length);
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kegels-')), br = await chromium.launch(), ff = f => fs.readFileSync(path.join(__dirname, f));
  const setup = async () => { const p = await br.newPage(); await p.setContent('<canvas id="c"></canvas>'); await p.addStyleTag({ content: `@font-face{font-family:"Barlow Condensed";font-style:italic;font-weight:800;src:url(data:font/woff2;base64,${ff('fonts/barlow-condensed-latin-800-italic.woff2').toString('base64')})}` }); for (const f of ['engine.js', 'songs.js']) await p.addScriptTag({ content: ff(f).toString() });
    await p.evaluate(async lv => { await document.fonts.load('italic 800 50px "Barlow Condensed"'); window.song = SONGS[lv]; window.L = song || LEVELS[lv]; window.N = chartOf(L); window.cv = document.getElementById('c'); window.R = makeRenderer(cv, 'tiktok'); R.resize(1080, 1920); }, level); return p; };
  const first = await setup();
  const { bpm, secs, offset, silent } = await first.evaluate(() => ({ bpm: L.bpm, silent: !!song, offset: song?.offset || 0, secs: song ? 59.9 : TOTAL * 60 / L.bpm }));
  if (!silent) { const audio = first.evaluate(async () => { const b = await renderSong(L), a = b.getChannelData(0), c = b.getChannelData(1), o = new Int16Array(a.length * 2); for (let i = 0; i < a.length; i++) { o[2 * i] = Math.max(-1, Math.min(1, a[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, c[i])) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); });
  fs.writeFileSync(path.join(dir, 'a.pcm'), Buffer.from(await audio, 'base64')); }
  const n = Math.round(secs * FPS); let next = 0;
  const pages = [first, ...await Promise.all(Array.from({ length: JOBS - 1 }, setup))];
  await Promise.all(pages.map(async p => { while (next < n) { const i = next++; const d = await p.evaluate(b => { R.draw(b, { notes: N, judged: (i, b) => b >= N[i].b ? { b: N[i].b, ok: true } : null, squeeze: autoSqueeze(N, b), card: true, song }); return cv.toDataURL('image/jpeg', .93); }, (i / FPS - offset) * bpm / 60); fs.writeFileSync(path.join(dir, String(i).padStart(5, '0') + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); } }));
  await br.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', FPS, '-i', path.join(dir, '%05d.jpg'), ...(silent ? [] : ['-f', 's16le', '-ar', 44100, '-ac', 2, '-i', path.join(dir, 'a.pcm')]), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', 21, '-pix_fmt', 'yuv420p', ...(silent ? [] : ['-c:a', 'aac', '-b:a', '192k', '-shortest']), '-movflags', '+faststart', out].map(String), { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true }); console.log(out, n, 'frames');
})();
