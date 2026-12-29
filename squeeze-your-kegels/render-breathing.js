// Renders a breathing video with its own sound: node render-breathing.js [sleep|calm|worship|goodness|oceans|waymaker|jireh|reasons|beautiful|need|gratitude|grace|piano|nuvole|river|clair|itiswell] [out.mp4]
// all but sleep and calm come out silent: add the TikTok sound in the app
// Needs playwright (with Chromium) and ffmpeg.
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const key = process.argv[2] || 'sleep', out = process.argv[3] || `breathe-${key}.mp4`, FPS = 30, JOBS = Math.max(1, Math.min(4, os.cpus().length));
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'breathe-')), br = await chromium.launch(), ff = f => fs.readFileSync(path.join(__dirname, f));
  const setup = async () => { const p = await br.newPage(); await p.setContent('<canvas id="c"></canvas>'); await p.addStyleTag({ content: `@font-face{font-family:"Barlow Condensed";font-style:italic;font-weight:800;src:url(data:font/woff2;base64,${ff('fonts/barlow-condensed-latin-800-italic.woff2').toString('base64')})}` }); await p.addScriptTag({ content: ff('breathe.js').toString() }); await p.evaluate(async k => { await document.fonts.load('italic 800 50px "Barlow Condensed"'); window.cv = document.getElementById('c'); window.V = makeBreather(cv, k); }, key); return p; };
  const pages = await Promise.all(Array.from({ length: JOBS }, setup));
  const { D, a } = await pages[0].evaluate(async k => { if (BREATHS[k].song) return { D: V.D }; const [l, r] = await renderBreath(k), o = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[2 * i] = Math.max(-1, Math.min(1, l[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { D: V.D, a: btoa(s) }; }, key);
  if (a) fs.writeFileSync(path.join(dir, 'a.pcm'), Buffer.from(a, 'base64')); const n = Math.round(D * FPS); let next = 0;
  await Promise.all(pages.map(async p => { while (next < n) { const i = next++, d = await p.evaluate(t => { V.draw(t); return cv.toDataURL('image/jpeg', .95); }, i / FPS); fs.writeFileSync(path.join(dir, String(i).padStart(5, '0') + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); } }));
  await br.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', FPS, '-i', path.join(dir, '%05d.jpg'), ...(a ? ['-f', 's16le', '-ar', 44100, '-ac', 2, '-i', path.join(dir, 'a.pcm')] : []), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', 19, '-pix_fmt', 'yuv420p', ...(a ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), '-movflags', '+faststart', out].map(String), { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true }); console.log(out, n, 'frames');
})();
