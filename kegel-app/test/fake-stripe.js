// A stand-in for Stripe's API, just the calls the app makes, so payments can be tested with no account and no money.
const http = require('node:http');
module.exports = () => {
  const db = { sessions: {}, customers: {}, subs: {}, configs: [], calls: [] }; let n = 0, base = '';
  const parse = s => { const o = {}; for (const [k, v] of new URLSearchParams(s)) { const ks = k.replace(/\]/g, '').split('['); let c = o; ks.forEach((x, i) => i === ks.length - 1 ? c[x] = v : c = c[x] ||= {}); } return o; };
  const srv = http.createServer((req, res) => { let raw = ''; req.on('data', c => raw += c); req.on('end', () => {
    const u = new URL(req.url, 'http://x'), p = u.pathname.replace('/v1/', ''), b = parse(raw), q = parse(u.search), out = (o, s = 200) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    db.calls.push(req.method + ' ' + p); if (req.headers.authorization !== 'Bearer sk_test_fake') return out({ error: { type: 'auth' } }, 401); let m;
    if (p === 'checkout/sessions' && req.method === 'POST') { const id = 'cs_test_' + ++n; db.sessions[id] = { id, status: 'open', payment_status: 'unpaid', created: Date.now() / 1000 | 0, metadata: b.metadata, req: b, url: base + '/pay/' + id }; return out(db.sessions[id]); }
    if ((m = p.match(/^checkout\/sessions\/(.+)/))) return db.sessions[m[1]] ? out(db.sessions[m[1]]) : out({ error: { type: 'missing' } }, 404);
    if (p === 'subscriptions') return out({ data: Object.values(db.subs).filter(s => s.customer === q.customer) });
    if (p === 'customers/search') { const c = q.query.match(/'([^']+)'$/)[1]; return out({ data: Object.values(db.customers).filter(x => x.metadata.restore_code === c) }); }
    if ((m = p.match(/^customers\/(.+)/))) { const c = db.customers[m[1]]; if (req.method === 'POST') Object.assign(c.metadata, b.metadata); return out(c); }
    if (p === 'billing_portal/configurations') { if (req.method === 'GET') return out({ data: db.configs }); const c = { id: 'bpc_' + ++n, ...b }; db.configs.push(c); return out(c); }
    if (p === 'billing_portal/sessions') return out({ url: base + '/portal/' + b.customer });
    out({ error: { type: 'missing' } }, 404); }); });
  return { db, srv, start: () => new Promise(r => srv.listen(0, () => { base = 'http://localhost:' + srv.address().port; r(base); })),
    pay(id) { const s = db.sessions[id], c = 'cus_' + ++n; db.customers[c] = { id: c, metadata: {} }; db.subs[c] = { customer: c, status: 'active', cancel_at_period_end: false, current_period_end: (Date.now() / 1000 | 0) + 3e6, items: { data: [{ price: { recurring: s.req.line_items[0].price_data.recurring } }] } }; Object.assign(s, { status: 'complete', payment_status: 'paid', customer: c }); return c; } };
};
