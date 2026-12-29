// Vercel entry point. vercel.json sends /api/<anything> here as ?p=<anything>.
const { handle } = require('../lib/core');
module.exports = async (req, res) => {
  const p = new URL(req.url, 'http://x').searchParams.get('p') || '';
  let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const r = await handle({ method: req.method, path: p.replace(/^\/+|\/+$/g, ''), headers: req.headers, body });
  res.statusCode = r.status; for (const [k, v] of Object.entries(r.headers)) res.setHeader(k, v); res.end(r.body);
};
