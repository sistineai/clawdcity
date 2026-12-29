/* Squeeze Your Kegels: the app. Songs and charts are in songs.js, drawing in engine.js. */
{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const PREVIEW = document.documentElement.dataset.preview === 'yes', APP = window.webkit?.messageHandlers?.syk, // APP: running inside the iPhone app
  native = (op, more) => APP.postMessage({ op, ...more }), KEYS = Object.keys(SONGS), LEVEL = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const R = makeRenderer($('cv')), CARD = ['#8a1f8f', '#a3480f', '#0f6a55', '#4a2bb0', '#a01c2c', '#7a6208'];
const ICON = { today: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>', songs: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', progress: '<path d="M4 20V11M12 20V4M20 20v-6"/>', learn: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.5M12 16.8v.1"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', tick: '<path d="M4 12l6 6L20 6"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

/* ---------- saved on this phone only ---------- */
let S = { v: 1, met: false, mode: 'follow', level: 'easy', buzz: true, best: {}, days: {}, sub: null };
const load = () => { try { const j = JSON.parse((APP && window.SAVED) || localStorage.getItem('syk') || 'null'); if (j && typeof j === 'object') S = { ...S, ...j }; } catch {} if (!LEVEL[S.level]) S.level = 'easy'; if (S.mode !== 'tap') S.mode = 'follow'; };
const save = () => { const j = JSON.stringify(S); if (APP) return native('save', { data: j }); try { localStorage.setItem('syk', j); } catch {} };
load();
const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const back = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return ymd(d); };
const today = () => S.days[ymd()] || { songs: [], sq: 0 };
function streak() { let n = 0, i = today().songs.length ? 0 : 1; while (S.days[back(i)]?.songs.length) { n++; i++; } return n; }
function longest() { let best = 0, run = 0, last = null; for (const k of Object.keys(S.days).filter(k => S.days[k].songs.length).sort()) { const t = Date.parse(k + 'T12:00Z'); run = last && t - last === 864e5 ? run + 1 : 1; last = t; best = Math.max(best, run); } return best; }

/* ---------- subscription ---------- */
let conf = { prices: { month: 499, year: 1499 }, free: 'squeeze', support: '', legal: '', open: false };
const paid = () => PREVIEW || (APP ? !!pro?.active : !!S.sub?.token), can = k => k === conf.free || paid();
let pro = null, shop = null; // iPhone app: what Apple says about this person's subscription, and Apple's own price text
const usd = c => '$' + (c / 100).toFixed(2), cost = k => APP ? shop?.[k] || '' : usd(conf.prices[k]);
window.sykStatus = p => { const was = paid(); pro = p; if (paid() !== was) draw(); if (!shop) stock(); };
const stock = () => native('products').then(x => { shop = x; draw(); }).catch(() => {});
async function api(method, p, body, auth) {
  let r; try { r = await fetch('api/' + p, { method, headers: { ...(body && { 'Content-Type': 'application/json' }), ...(auth && { Authorization: 'Bearer ' + S.sub?.token }) }, body: body && JSON.stringify(body) }); } catch { throw Object.assign(new Error('No connection. Check your internet and try again.'), { offline: true }); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.message || 'That did not work. Try again in a minute.'), { status: r.status }); return j;
}
const setSub = a => { S.sub = { token: a.token, code: a.code, plan: a.plan, ends: a.ends, renews: a.renews, trouble: a.trouble, at: Date.now() }; save(); personalManifest(); };
async function dropSub() { S.sub = S.sub?.code ? { code: S.sub.code } : null; save(); try { await caches.delete('syk-songs'); } catch {} }
// Added to an iPhone home screen, the app starts with empty storage. This lets it open already signed in.
async function personalManifest() { if (PREVIEW || !S.sub?.code) return; try { const m = await (await fetch('manifest.webmanifest')).json(), u = new URL('.', location.href).href; m.start_url = u + '?code=' + S.sub.code; m.scope = m.id = u; m.icons.forEach(i => i.src = u + i.src); $('manifest').href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify(m)); } catch {} }
async function boot() {
  if (PREVIEW) return; if (APP) { conf.free = 'squeeze'; fetch('config.json').then(r => r.json()).then(c => { conf.support = c.support; }).catch(() => {}); pro = await native('status'); draw(); await stock(); if (!shop) setTimeout(stock, 5000); return; }
  const q = new URLSearchParams(location.search), sid = q.get('paid'), code = q.get('code'), plans = q.get('plans'); if (q.size) history.replaceState(null, '', location.pathname);
  api('GET', 'config').then(c => { conf = c; draw(); if (plans) paywall(); }).catch(() => {});
  if (sid) { sheet('<h2>One second</h2><p>Confirming your payment.</p>'); try { setSub(await api('POST', 'claim', { session: sid })); welcome(); } catch (e) { sheet(`<h2>Not confirmed yet</h2><p>${esc(e.message)}</p><button class="go" data-a="retry" data-v="${esc(sid)}">Check again</button><button class="link" data-a="close">Close</button>`); } }
  else if (S.sub?.token) refresh();
  else if (code || S.sub?.code) { try { setSub(await api('POST', 'restore', { code: code || S.sub.code })); draw(); } catch {} }
}
async function refresh() { try { setSub(await api('POST', 'refresh', {}, true)); } catch (e) { if (e.status === 402 || e.status === 401) { const had = S.sub?.code; await dropSub(); if (e.status === 401 && had) try { setSub(await api('POST', 'restore', { code: had })); } catch {} } } draw(); }

/* ---------- sheets ---------- */
let lastFocus = null;
function sheet(html, lock) { if ($('sheet').hidden) lastFocus = document.activeElement; $('card').innerHTML = html; delete $('card').dataset.wait; $('sheet').hidden = false; $('sheet').scrollTop = 0; $('sheet').dataset.lock = lock ? 'y' : ''; $('card').focus(); }
function close() { $('sheet').hidden = true; if (lastFocus?.isConnected) lastFocus.focus(); }
let tt; function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 3200); }

let plan = 'year';
function paywall(why) {
  const p = conf.prices, off = APP ? shop?.off || 0 : Math.round((1 - p.year / (p.month * 12)) * 100), each = APP ? shop?.each : usd(Math.round(p.year / 12));
  if (APP && !shop) { native('products').then(x => { shop = x; if (!$('sheet').hidden && $('card').dataset.wait) paywall(why); }).catch(() => {}); sheet('<h2>Get the full workout</h2><p>Asking the App Store for prices. If this stays here, check your connection.</p><button class="go" data-a="paywall">Try again</button><div class="mid"><button class="link" data-a="close">Not now</button></div>'); $('card').dataset.wait = 'y'; return; }
  sheet(`<h2>${why ? esc(why) : 'Get the full workout'}</h2>
  <ul class="tick"><li>All ${KEYS.length} original songs, about a minute each</li><li>Easy, normal and hard for every song</li><li>A fresh three-song set every day</li><li>${APP ? 'Works with no signal' : 'Songs you have played work offline'}</li></ul>
  <div class="pick" role="radiogroup" aria-label="Plan"><button role="radio" data-a="plan" data-v="year" aria-checked="${plan === 'year'}"><span>Yearly<small>${esc(each || '')}${each ? ' a month' : ''}${off > 0 ? `, ${off}% less` : ''}</small></span><b>${esc(cost('year'))}</b></button>
  <button role="radio" data-a="plan" data-v="month" aria-checked="${plan === 'month'}"><span>Monthly<small>Billed every month</small></span><b>${esc(cost('month'))}</b></button></div>
  <button class="go" data-a="buy">${plan === 'year' ? `Get a year for ${esc(cost('year'))}` : `Get it for ${esc(cost('month'))} a month`}</button>
  <p class="fine mid">${APP ? `${esc(cost(plan))} is charged to your Apple Account today, then every ${plan} until you cancel. Cancel any time in your iPhone's Settings, at least a day before it renews.` : `Charged today, then every ${plan} until you cancel. Cancel any time in Settings.`}</p>
  <div class="mid"><button class="link" data-a="restore">${APP ? 'Restore purchases' : 'I already paid'}</button><button class="link" data-a="close">Not now</button></div>
  <p class="fine mid"><a href="terms.html">Terms of Use</a> and <a href="privacy.html">Privacy Policy</a></p>`);
}
const restoreSheet = m => sheet(`<h2>Restore</h2><p>Enter the code you were given when you paid.</p><input id="code" aria-label="Restore code" placeholder="SYK-ABCD-EFGH-JKMN" autocomplete="off" autocapitalize="characters" spellcheck="false">${m ? `<p role="alert">${esc(m)}</p>` : ''}<button class="go" data-a="dorestore">Restore</button>${conf.support ? `<p class="fine mid">Lost it? Email ${esc(conf.support)} from the address you paid with.</p>` : ''}<div class="mid"><button class="link" data-a="close">Close</button></div>`);
const welcome = () => sheet(`<h2>You're in</h2><p>Every song is unlocked. Save this code: it opens your subscription on any other phone.</p><div class="code">${esc(S.sub.code)}</div><button class="go" data-a="copycode">Copy code</button><p class="fine">To put the app on your home screen, use Share, then Add to Home Screen (iPhone), or the browser menu, then Install (Android).</p><div class="mid"><button class="link" data-a="close">Start squeezing</button></div>`);

/* first run: the safety check comes before any squeezing */
function meet(i = 0) {
  const P = [['Find the muscle', 'Imagine stopping a pee halfway, or holding in gas on a quiet bus. That lift, up and in, is your pelvic floor. Everything else stays loose: bum, thighs, belly.', 'Got it'],
    ['Two moves', 'An orange disc is a quick squeeze. A blue block is a hold, until the pink line. In between, let go completely. Letting go matters as much as squeezing.', 'Next'],
    ['Check with someone first if', '', 'None of these apply']];
  const body = i < 2 ? `<p>${P[i][1]}</p>` : `<ul class="tick"><li>you have pelvic pain, or squeezing hurts</li><li>you are pregnant, or gave birth recently</li><li>you have had pelvic or prostate surgery</li><li>you have trouble emptying your bladder</li></ul><p>For some people, more squeezing makes things worse. A doctor or pelvic floor physio can tell you which you are. This app is exercise, not medical advice.</p>`;
  sheet(`<h2>${P[i][0]}</h2>${body}<button class="go" data-a="meet" data-v="${i + 1}">${P[i][2]}</button>${i === 2 ? '<div class="mid"><button class="link" data-a="meet" data-v="3">I have checked, carry on</button></div>' : ''}`, true);
}

/* ---------- pages ---------- */
let tab = 'today';
const TABS = { today: 'Today', songs: 'Songs', progress: 'Progress', learn: 'How to' };
function daily() { const d = Math.floor(Date.parse(ymd() + 'T12:00Z') / 864e5), n = KEYS.length, a = (d * 3) % n, r = Math.floor(d * 3 / n); return [0, 1, 2].map(i => KEYS[((a + i) * 5 + r * 7) % n]); }
const nextUp = () => daily().find(k => !today().songs.includes(k));
const sqs = (k, l = S.level) => SONGS[k].levels[l].flicks.length + SONGS[k].levels[l].holds.length;
const levels = () => `<div class="row" role="group" aria-label="Difficulty">${Object.entries(LEVEL).map(([k, v]) => `<button data-a="level" data-v="${k}" aria-pressed="${k === S.level}">${v}</button>`).join('')}</div>`;
const PAGE = {
  today() {
    const set = daily(), done = today().songs, n = streak(), nx = nextUp();
    const list = `<ol class="set">${set.map(k => `<li class="${done.includes(k) ? 'done' : ''}"><i class="dot">${done.includes(k) ? svg('tick') : ''}</i>${esc(SONGS[k].title)}<span>${done.includes(k) ? 'Done' : sqs(k) + ' squeezes'}</span></li>`).join('')}</ol>`;
    if (!paid()) return `<h1>Squeeze your <b>Kegels</b></h1><p class="mid">Squeeze on the beat. Let go in between. Five lives.</p><button class="go" data-a="play" data-v="${conf.free}">Play a song</button><button class="btn" data-a="paywall" style="width:100%;margin-bottom:10px">Get all ${KEYS.length} songs<small>${APP && !shop ? 'See the plans' : `${esc(cost('year'))} a year or ${esc(cost('month'))} a month`}</small></button>`;
    return `<h1>${nx ? (n ? `${n} day${n > 1 ? 's' : ''} strong` : 'Three songs today') : 'Done for today'}</h1>${list}${nx ? `<button class="go" data-a="set">${done.length ? 'Next song' : 'Start'}</button>` : '<p class="mid">Nice work. Let it all rest until tomorrow: muscles get stronger while you do nothing.</p>'}`;
  },
  songs: () => `<h1>Songs</h1>${levels()}<ul class="songs">${KEYS.map(k => { const s = SONGS[k], b = S.best[k + '.' + S.level]; return `<li><button data-a="play" data-v="${k}" style="--c:${CARD[s.theme]}"><span><h3>${esc(s.title)}</h3><small>${esc(s.mood)}, ${sqs(k)} squeezes</small></span><span>${can(k) ? b != null ? `Best<br>${b} of 5` : svg('today') : svg('lock') + '<span hidden> locked</span>'}</span></button></li>`; }).join('')}</ul>`,
  progress() {
    const all = Object.values(S.days), sq = all.reduce((a, d) => a + d.sq, 0), wd = (new Date().getDay() + 6) % 7, cells = [];
    for (let i = 27 + wd + 1 - 7; i >= wd - 6; i--) { const k = back(i); cells.push(`<span class="${S.days[k]?.songs.length ? 'on' : ''}${i === 0 ? ' today' : ''}${i < 0 ? ' later' : ''}" title="${k}${S.days[k]?.songs.length ? ', trained' : ''}">${+k.slice(8)}</span>`); }
    return `<h1>Progress</h1><div class="nums"><div><b>${streak()}</b>day streak</div><div><b>${longest()}</b>longest</div><div><b>${sq.toLocaleString()}</b>squeezes</div></div><h2>Last four weeks</h2><div class="cal">${'MTWTFSS'.split('').map(d => `<i>${d}</i>`).join('')}${cells.join('')}</div><h2>What to expect</h2><p>This works like any muscle: think weeks and months of regular practice, not days. A few minutes most days beats one long session. If you leak, hurt, or things are not getting better, see a doctor or pelvic floor physio.</p><button data-a="settings" style="width:100%">Settings</button>`;
  },
  learn: () => `<h1>How to</h1><ul class="steps">${[['Lift, don\'t clench', 'Squeeze and lift up and in, like stopping a pee or holding in gas. Bum, thighs and belly stay loose.'], ['Orange disc: quick squeeze', 'One fast squeeze on the beat, then let go fully.'], ['Blue block: hold', 'Squeeze and keep it up until the pink line. If it fades early, let go and catch the next one. Holding gets easier.'], ['Let go all the way', 'Between squeezes, let everything drop. If you can\'t feel it drop, rest before the next one.'], ['Keep breathing', 'If you are holding your breath, you are pushing too hard. Drop a level.']].map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ul>
    <h2>Questions</h2>${[['How often?', 'One set of three songs a day is plenty. More is not better: tired muscles do worse work.'], ['Lying, sitting or standing?', 'Lying down is easiest. Move to sitting, then standing, as it gets easier.'], ['Is it only for women?', 'No. Everyone has a pelvic floor, and men can train it the same way.'], ['Can I practise while I pee?', 'No. Stopping mid-pee is only a way to find the muscle. Doing it often can stop your bladder emptying properly.'], ['When should I stop?', 'If it hurts, if you feel heaviness or dragging, or if leaking gets worse. Stop and see a doctor or pelvic floor physio.']].map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join('')}
    <h2>Sources</h2><p>The advice here follows public guidance from the <a href="https://www.niddk.nih.gov/health-information/urologic-diseases/kegel-exercises">US National Institutes of Health (NIDDK)</a>, <a href="https://medlineplus.gov/ency/patientinstructions/000141.htm">MedlinePlus</a> and the <a href="https://www.mayoclinic.org/health/kegel-exercises/WO00119">Mayo Clinic</a>.</p>
    <h2>Settings</h2><button data-a="settings" style="width:100%">Open settings</button>`,
};
function draw() { if (state !== 'menu') return; $('main').className = tab === 'today' ? 'home' : ''; $('main').innerHTML = `<div>${PAGE[tab]()}</div>`; $('tabs').innerHTML = Object.entries(TABS).map(([k, v]) => `<button data-a="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ''}>${svg(k)}${v}</button>`).join(''); }
function settings() {
  const s = S.sub, date = t => new Date(t * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const sub = APP ? (pro?.active ? `<p>${pro.ends ? `Cancelled. You have access until ${date(pro.ends)}.` : pro.renews ? `Active. Renews ${date(pro.renews)}.` : 'Active.'}</p><button data-a="manage">Manage or cancel</button>` : '<div class="row"><button data-a="paywall">Subscribe</button><button data-a="restore">Restore purchases</button></div>') : PREVIEW ? '<p>This is a preview: every song is open and nothing can be bought.</p><button data-a="paywall">See the price screen</button>' : s?.token ? `<p>${s.trouble ? 'Your last payment failed. Update your card to keep access.' : s.ends ? `Cancelled. You have access until ${date(s.ends)}.` : s.renews ? `Active. Renews ${date(s.renews)}.` : 'Active.'}</p><div class="row"><button data-a="manage">Manage or cancel</button><button data-a="showcode">Restore code</button></div>` : '<div class="row"><button data-a="paywall">Subscribe</button><button data-a="restore">I already paid</button></div>';
  sheet(`<h2>Settings</h2><div class="opt"><span>How you play<small>${S.mode === 'tap' ? 'Tap the screen with each squeeze and it keeps score' : 'Hands-free. You count your own misses'}</small></span><button data-a="mode">${S.mode === 'tap' ? 'Tap along' : 'Follow along'}</button></div>
  ${navigator.vibrate || APP ? `<div class="opt"><span>Vibration</span><button data-a="buzz">${S.buzz ? 'On' : 'Off'}</button></div>` : ''}${APP ? `<div class="opt"><label for="remind">Daily reminder<small>${S.remind ? 'One notification a day' : 'Off'}</small></label><span class="when"><input id="remind" type="time" value="${S.remind || '21:00'}"><button data-a="remind">${S.remind ? 'Turn off' : 'Turn on'}</button></span></div>` : PREVIEW ? '' : '<div class="opt"><span>Daily reminder<small>Adds a repeating event to your calendar</small></span><a class="btn" href="reminder.ics" download="reminder.ics">Add</a></div>'}
  <h2 style="font-size:28px;margin-top:20px">Subscription</h2>${sub}<h2 style="font-size:28px;margin-top:20px">Your data</h2><p>Your streak and scores stay on this phone. We never see them.</p><button data-a="wipe">Delete my progress</button>
  <p class="fine" style="margin-top:18px">${conf.support ? `Help: ${esc(conf.support)}. ` : ''}<a href="terms.html">Terms</a>, <a href="privacy.html">Privacy</a>. The songs were made with AI.</p><button class="go" data-a="close">Done</button>`);
}

/* ---------- playing ---------- */
let state = 'menu', ac, src, t0 = 0, song, sk, notes, lives, res, down = false, sq = 0, run = 0, inSet = false, lock, copyText = '';
const bufs = new Map();
const beatAt = s => { const B = song.beats, n = B.length - 1; if (s <= B[0]) return (s - B[0]) / (B[1] - B[0]); if (s >= B[n]) return n + (s - B[n]) / (B[n] - B[n - 1]); let a = 0, b = n; while (b - a > 1) { const m = a + b >> 1; B[m] <= s ? a = m : b = m; } return a + (s - B[a]) / (B[b] - B[a]); };
const secs = () => ac.currentTime - t0 - (ac.outputLatency || 0), beatNow = () => beatAt(secs());
const win = s => s * song.bpm / 60; // seconds to beats
const stop = () => { run++; if (src) { src.onended = null; try { src.stop(); } catch {} src = null; } lock?.release?.().catch(() => {}); lock = null; if (APP) native('awake', { on: false }); };
async function audio(k) {
  if (bufs.has(k)) return bufs.get(k); const url = PREVIEW || APP ? `songs/${k}.mp3` : `api/song/${k}`; let c, r;
  try { c = PREVIEW || APP ? null : await caches.open('syk-songs'); r = await c?.match(url); } catch {}
  if (!r) { try { r = await fetch(url, S.sub?.token ? { headers: { Authorization: 'Bearer ' + S.sub.token } } : {}); } catch { throw new Error('You are offline, and this song is not saved on your phone yet.'); }
    if (r.status === 402) throw Object.assign(new Error('That song is for subscribers.'), { locked: true }); if (!r.ok) throw new Error('That song did not load. Try again.'); try { await c?.put(url, r.clone()); } catch {} }
  const b = await ac.decodeAudioData(await r.arrayBuffer()); if (bufs.size > 1) bufs.delete(bufs.keys().next().value); bufs.set(k, b); return b;
}
async function play(k, again) {
  if (!can(k)) return paywall(); stop(); const my = run; sk = k;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}   // play even with the iPhone's silent switch on
  ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); sheet(`<h2>${esc(SONGS[k].title)}</h2><p>Loading. Get comfy and let everything drop.</p>`, true);
  let b; try { b = await audio(k); if (my !== run) return; } catch (e) { if (my !== run) return; if (e.locked && S.sub?.token && !again) { await refresh(); return play(k, true); } state = 'menu'; document.body.classList.remove('play'); draw(); return e.locked ? paywall() : sheet(`<h2>Hmm</h2><p>${esc(e.message)}</p><button class="go" data-a="play" data-v="${k}">Try again</button><div class="mid"><button class="link" data-a="close">Close</button></div>`); }
  await ac.resume(); if (my !== run) return; song = SONGS[k]; notes = chartOf(song.levels[S.level]); lives = 5; res = notes.map(() => null); down = false; sq = 0;
  src = ac.createBufferSource(); src.buffer = b; src.connect(ac.destination); t0 = ac.currentTime + .25; src.start(t0); $('sheet').hidden = true; state = 'play'; document.body.classList.add('play'); $('pause').hidden = false; $('miss').hidden = S.mode === 'tap'; document.activeElement?.blur(); fit();
  if (APP) native('awake', { on: true }); else try { lock = await navigator.wakeLock?.request('screen'); } catch {}
}
const buzz = n => { if (!S.buzz) return; if (APP) return native('buzz', { big: n > 30 }); try { navigator.vibrate?.(n); } catch {} };
const lose = () => { lives = Math.max(0, lives - 1); buzz(60); };
function press() { if (state !== 'play' || S.mode !== 'tap' || down) return; down = true; const b = beatNow(); let bi = -1, bd = win(.19); notes.forEach((n, i) => { const d = Math.abs(n.b - b); if (!res[i] && d <= bd) { bd = d; bi = i; } }); if (bi >= 0) { res[bi] = { b, ok: true }; buzz(15); } }
function release() { if (!down) return; down = false; if (state !== 'play') return; const b = beatNow(); notes.forEach((n, i) => { if (n.len && res[i]?.ok && !res[i].done) { res[i].done = true; if (b < n.b + n.len - win(.35)) { res[i] = { b, ok: false, done: true }; lose(); } } }); }
const missed = () => { if (state === 'play' && beatNow() < song.end) lose(); };
function pause() { if (state !== 'play') return; release(); state = 'pause'; ac.suspend(); $('pause').hidden = $('miss').hidden = true; sheet('<h2>Paused</h2><p>Let everything go. Breathe.</p><button class="go" data-a="resume">Carry on</button><div class="mid"><button class="link" data-a="quit">Stop here</button></div>', true); }
async function resume() { await ac.resume(); state = 'play'; $('sheet').hidden = true; $('pause').hidden = false; $('miss').hidden = S.mode === 'tap'; }
function leave() { stop(); ac?.resume(); state = 'menu'; inSet = false; document.body.classList.remove('play'); $('pause').hidden = $('miss').hidden = $('sheet').hidden = true; draw(); fit(); }
function finish() {
  state = 'done'; stop(); $('pause').hidden = $('miss').hidden = true; const id = sk + '.' + S.level, old = S.best[id], r = RANKS[rankOf(lives)], d = S.days[ymd()] ||= { songs: [], sq: 0 };
  if (!d.songs.includes(sk)) d.songs.push(sk); d.sq += notes.length; S.best[id] = Math.max(old ?? 0, lives); save(); copyText = `${song.title}, ${LEVEL[S.level].toLowerCase()}: ${lives} of 5 lives left. ${r[1]}.`;
  const nx = inSet && nextUp(), n = streak(), up = { easy: 'normal', normal: 'hard' }[S.level], ready = up && lives >= 4 && Object.keys(S.best).filter(k => k.endsWith('.' + S.level) && S.best[k] >= 4).length >= 6;
  const say = `${notes.length} squeezes${old != null && lives > old ? ', and a new best' : ''}. ` + (inSet && !nx ? `That's today's set done. ${n} day${n > 1 ? 's' : ''} in a row. Rest now.` : 'Now relax fully.');
  sheet(`<div class="mid"><h2>${r[1]}</h2><div class="big" style="--c:${r[2]}">${lives}</div><p>${lives === 1 ? 'life' : 'lives'} left after ${say}</p>${ready ? `<p>You keep finishing with lives to spare. <button class="link" data-a="level" data-v="${up}">Move up to ${LEVEL[up].toLowerCase()}</button></p>` : ''}
  ${nx ? `<button class="go" data-a="next">Next: ${esc(SONGS[nx].title)}</button>` : !paid() ? `<button class="go" data-a="paywall">Get the other ${KEYS.length - 1} songs</button>` : `<button class="go" data-a="${inSet ? 'quit' : 'again'}">${inSet ? 'Done' : 'Go again'}</button>`}
  <div class="row">${inSet && !nx ? '' : `<button data-a="${!paid() ? 'again' : 'quit'}">${!paid() ? 'Go again' : 'Home'}</button>`}<button data-a="share">${APP ? 'Share score' : 'Copy score'}</button></div>${!paid() ? '<button class="link" data-a="quit">Home</button>' : ''}</div>`, true);
}

/* ---------- buttons ---------- */
const copy = async (t, ok) => { try { await navigator.clipboard.writeText(t); toast(ok); } catch { toast('Copying is blocked here. Press and hold the text instead.'); } };
const ACT = {
  tab: v => { tab = v; draw(); $('main').scrollTop = 0; $('tabs').querySelector('[aria-current]')?.focus(); }, level: v => { S.level = v; save(); if (state === 'done') { toast(LEVEL[v] + ' from now on'); document.querySelector('#card [data-a=level]')?.parentElement.remove(); } else { draw(); document.querySelector(`[data-a=level][data-v=${v}]`)?.focus(); } },
  play: k => { inSet = false; play(k); }, set: () => { inSet = true; play(nextUp() || daily()[0]); }, next: () => play(nextUp() || daily()[0]), again: () => play(sk), resume, quit: leave,
  meet: v => { if (+v < 3) meet(+v); else { S.met = true; save(); close(); } }, close, settings, paywall: () => { if (state === 'done') leave(); paywall(); }, restore: async (_, b) => { if (!APP) return restoreSheet(); b.disabled = true; try { pro = await native('restore'); draw(); if (pro.active) { close(); toast('Welcome back. Everything is unlocked.'); } else { b.disabled = false; toast('No active subscription on this Apple Account.'); } } catch { b.disabled = false; toast('The App Store did not answer. Try again.'); } },
  remind: async () => { const t = $('remind').value || '21:00'; if (S.remind) { S.remind = null; native('remind', { on: false }); } else { const yes = await native('remind', { on: true, at: t }); if (!yes) return toast('Notifications are off for this app. Turn them on in iPhone Settings.'); S.remind = t; } save(); settings(); },
  plan: v => { plan = v; paywall(); document.querySelector(`#card [data-v=${v}]`)?.focus(); }, mode: () => { S.mode = S.mode === 'tap' ? 'follow' : 'tap'; save(); settings(); }, buzz: () => { S.buzz = !S.buzz; save(); buzz(40); settings(); },
  buy: async (_, b) => { if (APP) { b.disabled = true; b.textContent = 'One moment'; try { const x = await native('buy', { plan }); pro = x.status; draw(); if (pro.active) { close(); toast("You're in. Every song is unlocked."); } else { paywall(); if (x.pending) toast('Waiting for approval. It unlocks as soon as that comes through.'); } } catch (e) { paywall(); toast('That did not go through. You have not been charged.'); } return; } if (PREVIEW) return toast('This is a preview. Payments open at launch.'); b.disabled = true; b.textContent = 'Opening checkout'; try { location.href = (await api('POST', 'checkout', { plan })).url; } catch (e) { toast(e.message); paywall(); } },
  dorestore: async (_, b) => { const code = $('code').value.trim(); if (!code) return $('code').focus(); b.disabled = true; try { setSub(await api('POST', 'restore', { code })); draw(); close(); toast('Welcome back. Everything is unlocked.'); } catch (e) { restoreSheet(e.message); $('code').value = code; } },
  retry: async sid => { try { setSub(await api('POST', 'claim', { session: sid })); draw(); welcome(); } catch (e) { toast(e.message); } },
  manage: async (_, b) => { if (APP) { pro = await native('manage'); draw(); return settings(); } b.disabled = true; try { location.href = (await api('POST', 'manage', {}, true)).url; } catch (e) { b.disabled = false; toast(e.message); } },
  showcode: () => welcome(), copycode: () => copy(S.sub.code, 'Copied. Keep it somewhere safe.'), share: () => APP ? native('share', { text: copyText + ' Squeeze Your Kegels' }) : copy(copyText, 'Copied'),
  wipe: () => sheet('<h2>Delete progress?</h2><p>Your streak, scores and calendar will be gone for good. Your subscription is not affected.</p><button class="go" data-a="dowipe">Delete it</button><div class="mid"><button class="link" data-a="settings">Keep it</button></div>'), dowipe: () => { S.best = {}; S.days = {}; save(); draw(); close(); toast('Deleted'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) ACT[b.dataset.a](b.dataset.v, b); });
$('sheet').addEventListener('click', e => { if (e.target === $('sheet') && !$('sheet').dataset.lock) close(); });
$('pause').onclick = pause; $('miss').onclick = () => { missed(); $('miss').blur(); };
$('cv').addEventListener('pointerdown', e => { e.preventDefault(); try { $('cv').setPointerCapture(e.pointerId); } catch {} press(); });
for (const t of ['pointerup', 'pointercancel']) $('cv').addEventListener(t, release);
$('cv').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (state === 'play') pause(); else if (state === 'pause') resume(); else if (!$('sheet').hidden && !$('sheet').dataset.lock) close(); return; }
  if (e.key === 'Enter' && e.target.id === 'code') return document.querySelector('[data-a=dorestore]').click();
  if (e.key === 'Tab' && !$('sheet').hidden) { const f = [...$('card').querySelectorAll('button,a,input')], a = document.activeElement; if (f.length && (e.shiftKey ? a === f[0] || a === $('card') : a === f.at(-1))) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus(); } return; }
  if (e.code !== 'Space' || state !== 'play' || e.target.closest?.('button')) return; e.preventDefault(); if (!e.repeat) S.mode === 'tap' ? press() : missed();
});
addEventListener('keyup', e => { if (e.code === 'Space') release(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (state === 'menu') draw(); });

/* ---------- picture ---------- */
const fit = () => R.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2, 1600 / innerHeight));
const demoSong = SONGS.squeeze, demo = chartOf(demoSong.levels.normal), perfect = N => (i, b) => b >= N[i].b ? { b: N[i].b, ok: true } : null;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let lt = 0, skip = 0;
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ts - lt) / 1000); lt = ts;
  if (state === 'play') {
    const b = beatNow(), tap = S.mode === 'tap', late = win(.19);
    if (tap) { notes.forEach((n, i) => { if (!res[i] && b > n.b + late) { res[i] = { b, ok: false, done: true }; lose(); } if (n.len && res[i]?.ok && b >= n.b + n.len) res[i].done = true; }); sq += ((down ? 1 : 0) - sq) * Math.min(1, dt * 16); }
    const w = song.words.find(x => b >= x[0] - .3 && b < x[1] + .6);
    R.draw(b, { notes, song, sub: w ? w[2] : song.title, judged: tap ? i => res[i] : perfect(notes), squeeze: tap ? sq : autoSqueeze(notes, b), hearts: lives });
    if (b > song.end + 1.5) finish();
  } else if (state === 'menu' && tab === 'today' && !(skip++ & 1)) { const b = calm ? 9.4 : 6 + (ts / 1000 * 1.5) % 100; R.draw(b, { notes: demo, song: demoSong, judged: perfect(demo), squeeze: autoSqueeze(demo, b), bare: true }); }
}
addEventListener('resize', fit); fit(); draw(); requestAnimationFrame(frame); boot(); if (!S.met) meet();
document.addEventListener('change', e => { if (e.target.id === 'remind' && S.remind && e.target.value) { S.remind = e.target.value; save(); native('remind', { on: true, at: S.remind }); } });
if (!PREVIEW && !APP && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
