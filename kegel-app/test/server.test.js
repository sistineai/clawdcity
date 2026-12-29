// Payments and access, against the stand-in Stripe.
const assert = require('node:assert'), fake = require('./fake-stripe')();
(async () => {
  const stripe = await fake.start(), server = require('../server'); await new Promise(r => server.listen(0, r)); const U = 'http://localhost:' + server.address().port;
  const call = async (method, p, body, token) => { const r = await fetch(U + '/api/' + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) }); return { s: r.status, type: r.headers.get('content-type'), j: r.headers.get('content-type').includes('json') ? await r.json() : (await r.arrayBuffer()).byteLength }; };
  let n = 0; const ok = (name, c) => { assert(c, name); n++; console.log('ok', name); };
  for (const k of ['STRIPE_SECRET_KEY', 'SUPPORT_EMAIL', 'LEGAL_NAME', 'APP_URL', 'TOKEN_SECRET']) delete process.env[k];
  ok('refuses to sell before it is set up', (await call('POST', 'checkout', { plan: 'year' })).s === 503);
  ok('locked songs stay locked before setup', (await call('GET', 'song/steel')).s >= 400);
  Object.assign(process.env, { STRIPE_API: stripe, STRIPE_SECRET_KEY: 'sk_test_fake', SUPPORT_EMAIL: 'help@example.com', LEGAL_NAME: 'Example', APP_URL: U });
  ok('health is clean once set up', (await call('GET', 'health')).j.ok);
  ok('free song plays for anyone', (await call('GET', 'song/squeeze')).j > 5e5);
  ok('other songs are locked', (await call('GET', 'song/steel')).s === 402);
  ok('a made-up pass is refused', (await call('GET', 'song/steel', null, 'abc.def')).s === 402);
  ok('odd song names are refused', (await call('GET', 'song/..%2f..%2fpackage')).s === 404);
  ok('unknown plan refused', (await call('POST', 'checkout', { plan: 'free' })).s === 400);
  for (const [plan, amt] of [['month', '499'], ['year', '1499']]) { const c = await call('POST', 'checkout', { plan }), s = Object.values(fake.db.sessions).at(-1).req; ok(`${plan} charges ${amt} with no trial`, c.j.url && s.line_items[0].price_data.unit_amount === amt && s.line_items[0].price_data.recurring.interval === plan && !JSON.stringify(s).includes('trial')); }
  const id = Object.keys(fake.db.sessions).at(-1);
  ok('unpaid checkout gives nothing', (await call('POST', 'claim', { session: id })).s === 402);
  const cus = fake.pay(id), a = await call('POST', 'claim', { session: id });
  ok('paying gives a pass and a restore code', a.s === 200 && a.j.token && /^SYK(-[A-Z2-9]{4}){3}$/.test(a.j.code) && a.j.plan === 'year');
  ok('claiming twice keeps the same code', (await call('POST', 'claim', { session: id })).j.code === a.j.code);
  ok('the pass opens every song', (await Promise.all(Object.keys(require('../public/songs.js')).map(k => call('GET', 'song/' + k, null, a.j.token)))).every(r => r.s === 200 && r.j > 5e5));
  const bad = a.j.token.slice(0, -2) + 'xx'; ok('a tampered pass is refused', (await call('GET', 'song/steel', null, bad)).s === 402);
  ok('restore works, in any spelling', (await call('POST', 'restore', { code: a.j.code.toLowerCase().replace(/-/g, ' ') })).s === 200);
  ok('wrong code refused', (await call('POST', 'restore', { code: 'SYK-AAAA-BBBB-CCCC' })).s === 404);
  ok('a quote in the code cannot reach the search', (await call('POST', 'restore', { code: "SYK-AA'A-BBBB-CCCC" })).s === 400);
  ok('manage opens the portal with cancel on', (await call('POST', 'manage', {}, a.j.token)).j.url.includes(cus) && fake.db.configs[0].features.subscription_cancel.enabled === 'true');
  await call('POST', 'manage', {}, a.j.token); ok('portal settings are made once', fake.db.configs.length === 1);
  fake.db.subs[cus].cancel_at_period_end = true; ok('cancelled but paid up keeps access and shows the end date', (await call('POST', 'refresh', {}, a.j.token)).j.ends > 0);
  fake.db.subs[cus].status = 'past_due'; ok('a failed card keeps access while Stripe retries', (await call('POST', 'refresh', {}, a.j.token)).j.trouble);
  fake.db.subs[cus].status = 'canceled'; ok('ended subscription loses access', (await call('POST', 'refresh', {}, a.j.token)).s === 402 && (await call('POST', 'restore', { code: a.j.code })).s === 402);
  const real = Date.now; Date.now = () => real() + 8 * 864e5; ok('a pass runs out after a week', (await call('GET', 'song/steel', null, a.j.token)).s === 402); Date.now = real;
  ok('site files cannot escape the public folder', (await fetch(U + '/..%2fpackage.json')).status === 404);
  // the Vercel entry point answers the same way
  const v = await new Promise(r => { const h = {}; require('../api/index.js')({ method: 'GET', url: '/api/index?p=config', headers: {} }, { setHeader: (k, x) => h[k] = x, end: b => r(JSON.parse(b)) }); }); ok('Vercel entry point works', v.prices.year === 1499 && v.open);
  console.log(n, 'server checks passed'); process.exit(0);
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
