// The whole server: checkout, subscriber access, restore, cancel, and the songs. No dependencies and no database;
// Stripe is the record of who has paid.
const crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path');

const FREE_SONG = 'squeeze';
const SONGS = new Set(fs.readdirSync(path.join(__dirname, '..', 'songs')).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)));
const env = k => (process.env[k] || '').trim();
const cents = (k, d) => { const n = parseInt(env(k), 10); return n >= 50 ? n : d; };
const prices = () => ({ month: cents('PRICE_MONTH_CENTS', 499), year: cents('PRICE_YEAR_CENTS', 1499), currency: 'usd' });
const missing = () => ['STRIPE_SECRET_KEY', 'SUPPORT_EMAIL', 'LEGAL_NAME', 'APP_URL'].filter(k => !env(k));
const DAY = 86400, now = () => Math.floor(Date.now() / 1000);

class Oops extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }

async function stripe(method, url, params) {
  const flat = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => { const n = pre ? `${pre}[${k}]` : k; return v && typeof v === 'object' ? flat(v, n) : v == null ? [] : [[n, String(v)]]; });
  const q = params ? new URLSearchParams(flat(params)).toString() : '';
  const r = await fetch((env('STRIPE_API') || 'https://api.stripe.com') + '/v1/' + url + (method === 'GET' && q ? '?' + q : ''), {
    method, body: method === 'GET' ? undefined : q, signal: AbortSignal.timeout(15000),
    headers: { Authorization: 'Bearer ' + env('STRIPE_SECRET_KEY'), 'Content-Type': 'application/x-www-form-urlencoded', 'Stripe-Version': '2024-06-20' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error('stripe', method, url.split('?')[0], r.status, j.error?.type, j.error?.code, j.error?.message); throw new Oops(r.status === 404 ? 404 : 502, 'stripe', 'The payment service did not answer properly. Try again in a minute.'); }
  return j;
}

/* access pass: signed, lasts a week, renewed whenever the app opens online */
const key = () => { const k = env('TOKEN_SECRET') || env('STRIPE_SECRET_KEY'); if (!k) throw new Oops(503, 'setup', 'Payments are not switched on yet.'); return crypto.createHash('sha256').update('syk-pass:' + k).digest(); };
const mac = s => crypto.createHmac('sha256', key()).update(s).digest('base64url');
const pass = customer => { const p = Buffer.from(JSON.stringify({ c: customer, e: now() + 7 * DAY })).toString('base64url'); return p + '.' + mac(p); };
function readPass(t, grace = 0) {
  const [p, m] = String(t || '').split('.'); if (!p || !m) return null; const a = Buffer.from(m), b = Buffer.from(mac(p));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { const d = JSON.parse(Buffer.from(p, 'base64url')); return d.e + grace > now() ? d : null; } catch { return null; }
}
const bearer = q => String(q.headers.authorization || '').replace(/^Bearer /i, '');

async function liveSub(customer) { // past_due keeps access while Stripe retries the card
  const l = await stripe('GET', 'subscriptions', { customer, status: 'all', limit: 20 });
  return l.data.find(s => ['active', 'trialing', 'past_due'].includes(s.status)) || null;
}
const AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => 'SYK-' + [0, 1, 2].map(() => Array.from({ length: 4 }, () => AB[crypto.randomInt(AB.length)]).join('')).join('-');
const access = (customer, sub, code) => ({ token: pass(customer), code, plan: sub.items?.data?.[0]?.price?.recurring?.interval || null, ends: sub.cancel_at_period_end ? sub.current_period_end : null, renews: sub.cancel_at_period_end ? null : sub.current_period_end, trouble: sub.status === 'past_due' });
async function codeFor(customer) {
  const c = await stripe('GET', 'customers/' + customer); if (c.metadata?.restore_code) return c.metadata.restore_code;
  const code = newCode(); await stripe('POST', 'customers/' + customer, { metadata: { restore_code: code } }); return code;
}

const routes = {
  'GET config': async () => ({ prices: prices(), free: FREE_SONG, support: env('SUPPORT_EMAIL'), legal: env('LEGAL_NAME'), open: !missing().length }),
  'GET health': async () => ({ ok: !missing().length, missing: missing(), songs: SONGS.size }),

  'POST checkout': async q => {
    if (missing().length) throw new Oops(503, 'setup', 'Payments are not switched on yet.');
    const plan = q.body.plan === 'month' ? 'month' : q.body.plan === 'year' ? 'year' : null; if (!plan) throw new Oops(400, 'plan', 'Pick monthly or yearly.');
    const p = prices(), base = env('APP_URL').replace(/\/+$/, ''), money = '$' + (p[plan] / 100).toFixed(2);
    const s = await stripe('POST', 'checkout/sessions', {
      mode: 'subscription', success_url: base + '/?paid={CHECKOUT_SESSION_ID}', cancel_url: base + '/?plans=1', allow_promotion_codes: true,
      line_items: { 0: { quantity: 1, price_data: { currency: p.currency, unit_amount: p[plan], recurring: { interval: plan }, product_data: { name: 'SYK membership' } } } },
      custom_text: { submit: { message: `${money} today, then ${money} every ${plan} until you cancel. Cancel any time in the app's settings.` } },
      metadata: { app: 'syk' }, subscription_data: { metadata: { app: 'syk' } } });
    return { url: s.url };
  },

  'POST claim': async q => { // straight after paying
    const id = String(q.body.session || ''); if (!/^cs_[A-Za-z0-9_]+$/.test(id)) throw new Oops(400, 'session', 'That payment link does not look right.');
    const s = await stripe('GET', 'checkout/sessions/' + id);
    if (s.metadata?.app !== 'syk' || s.status !== 'complete' || s.payment_status === 'unpaid') throw new Oops(402, 'unpaid', 'That payment has not gone through.');
    if (s.created < now() - 2 * DAY) throw new Oops(410, 'old', 'That link has expired. Use your restore code instead.');
    const sub = await liveSub(s.customer); if (!sub) throw new Oops(402, 'inactive', 'That subscription is not active.');
    return access(s.customer, sub, await codeFor(s.customer));
  },

  'POST refresh': async q => { // an out-of-date pass can still be renewed, if the subscription is live
    const d = readPass(bearer(q), 400 * DAY); if (!d) throw new Oops(401, 'pass', 'Please restore your subscription.');
    const sub = await liveSub(d.c); if (!sub) throw new Oops(402, 'inactive', 'Your subscription has ended.');
    return access(d.c, sub, await codeFor(d.c));
  },

  'POST restore': async q => {
    const raw = String(q.body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^SYK/, ''); if (raw.length !== 12) throw new Oops(400, 'code', 'A restore code looks like SYK-ABCD-EFGH-JKMN.');
    const code = 'SYK-' + raw.match(/.{4}/g).join('-'), r = await stripe('GET', 'customers/search', { query: `metadata['restore_code']:'${code}'`, limit: 1 });
    const c = r.data?.[0]; if (!c) throw new Oops(404, 'code', 'No subscription matches that code. If you paid in the last couple of minutes, wait a moment and try again.');
    const sub = await liveSub(c.id); if (!sub) throw new Oops(402, 'inactive', 'That subscription has ended.');
    return access(c.id, sub, code);
  },

  'POST manage': async q => {
    const d = readPass(bearer(q), 400 * DAY); if (!d) throw new Oops(401, 'pass', 'Please restore your subscription first.');
    const l = await stripe('GET', 'billing_portal/configurations', { active: true, limit: 100 });
    const mine = l.data.find(c => c.metadata?.app === 'syk') || await stripe('POST', 'billing_portal/configurations', {
      business_profile: { headline: 'Manage your SYK membership' }, metadata: { app: 'syk' },
      features: { subscription_cancel: { enabled: true, mode: 'at_period_end' }, payment_method_update: { enabled: true }, invoice_history: { enabled: true }, customer_update: { enabled: true, allowed_updates: { 0: 'email' } } } });
    return { url: (await stripe('POST', 'billing_portal/sessions', { customer: d.c, configuration: mine.id, return_url: env('APP_URL') })).url };
  },
};

// q: { method, path: 'checkout', headers, body: object }  ->  { status, headers, body: Buffer }
async function handle(q) {
  const json = (status, o) => ({ status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: Buffer.from(JSON.stringify(o)) });
  try {
    const song = q.path.match(/^song\/([a-z]+)$/);
    if (song && q.method === 'GET') {
      if (!SONGS.has(song[1])) throw new Oops(404, 'song', 'No such song.');
      if (song[1] !== FREE_SONG && !readPass(bearer(q))) throw new Oops(402, 'locked', 'That song is for subscribers.');
      return { status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, max-age=31536000' }, body: fs.readFileSync(path.join(__dirname, '..', 'songs', song[1] + '.mp3')) };
    }
    const f = routes[q.method + ' ' + q.path]; if (!f) throw new Oops(404, 'route', 'Nothing here.');
    return json(200, await f({ ...q, body: q.body && typeof q.body === 'object' ? q.body : {} }));
  } catch (e) {
    if (!(e instanceof Oops)) console.error(e);
    return e instanceof Oops ? json(e.status, { error: e.code, message: e.message }) : json(500, { error: 'server', message: 'Something went wrong on our side. Try again in a minute.' });
  }
}
module.exports = { handle };
