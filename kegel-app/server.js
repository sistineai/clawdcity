// Runs the app anywhere Node 18+ runs: node server.js. Also used for the tests.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { handle } = require('./lib/core');
const PUB = path.join(__dirname, 'public'), HEAD = Object.fromEntries(require('./vercel.json').headers[0].headers.map(h => [h.key, h.value]));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), done = (s, h, b) => { res.writeHead(s, { ...HEAD, ...h }); res.end(b); };
  if (u.pathname.startsWith('/api/')) {
    let raw = ''; req.on('data', c => { raw += c; if (raw.length > 1e5) req.destroy(); });
    return req.on('end', async () => { let body = {}; try { body = JSON.parse(raw || '{}'); } catch {} const r = await handle({ method: req.method, path: u.pathname.slice(5).replace(/\/+$/, ''), headers: req.headers, body }); done(r.status, r.headers, r.body); });
  }
  let p; try { p = path.normalize(path.join(PUB, decodeURIComponent(u.pathname))); } catch { return done(400, {}, 'Bad address'); }
  if (p !== PUB && !p.startsWith(PUB + path.sep)) return done(404, {}, 'Not found');
  for (const f of [p, p + '.html', path.join(p, 'index.html')]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return done(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }, fs.readFileSync(f));
  done(404, { 'Content-Type': 'text/plain' }, 'Not found');
});
if (require.main === module) server.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
module.exports = server;
