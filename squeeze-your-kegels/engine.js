/* Squeeze Your Kegels: chart, music and drawing.
   Everything is a function of the beat, so the game and the video renderer share it. */
const LEVELS = {
  chill:  { name: 'Chill',  bpm: 80,  flicks: [6, 10, 14, 18, 22, 26, 30, 66, 70, 74, 78, 82], holds: [[36, 4], [43, 4], [51, 7], [87, 5]] },
  steady: { name: 'Steady', bpm: 104, flicks: [6, 8, 10, 12, 14, 18, 20, 22, 23, 26, 28, 30, 31, 65, 66, 67, 69, 70, 71, 73, 74, 75, 77, 78, 81, 83, 85], holds: [[34, 5], [42, 5], [50, 10], [87, 7]] },
  savage: { name: 'Savage', bpm: 124, flicks: [5, 6, 8, 10, 11, 13, 14, 17, 18, 19, 21, 22, 24, 25, 27, 28, 30, 65, 66, 67, 68, 70, 71, 72, 73, 75, 76, 77, 78, 80, 81, 82, 83, 85], holds: [[33, 6], [41, 7], [50, 12], [87, 8]] },
};
const END = 96, DEFAULT_END = END, TOTAL = 104; // beats: six rounds of 16, then the scorecard
const RANKS = [['5', 'Floor of steel', '#ffd23e'], ['3-4', 'Solid', '#5ff0b0'], ['1-2', 'Wobbly', '#ff9a4d'], ['0', 'Jelly', '#ff4d7d']];
const rankOf = n => n >= 5 ? 0 : n >= 3 ? 1 : n >= 1 ? 2 : 3;
const chartOf = L => [...L.flicks.map(b => ({ b, len: 0 })), ...L.holds.map(([b, len]) => ({ b, len }))].sort((x, y) => x.b - y.b);

const THEMES = [
  { sky: ['#1a0533', '#8a1f8f'], edge: '#ff5fd0', tiles: ['#7a0f86', '#a3179c', '#4d0b66'], props: ['speaker', 'crowd', 'flag', 'crowd'], back: 'crowd' },
  { sky: ['#0d1a2b', '#b8662a'], edge: '#ffb13d', tiles: ['#a3480f', '#c98a10', '#6b2b10'], props: ['house', 'crowd', 'bin', 'house'], back: 'city' },
  { sky: ['#04202b', '#13806f'], edge: '#5dffa6', tiles: ['#0f7a48', '#17a05b', '#0a5236'], props: ['flag', 'crowd', 'lights', 'crowd'], back: 'crowd' },
  { sky: ['#0d0530', '#5a2bc0'], edge: '#b18cff', tiles: ['#2a17a0', '#4a1fb8', '#1a0f66'], props: ['planet', 'guitar', 'rock', 'guitar'], back: 'hills' },
  { sky: ['#1f0410', '#b3202c'], edge: '#ff6a55', tiles: ['#96121f', '#b8351a', '#5c0b1b'], props: ['speaker', 'fire', 'crowd', 'fire'], back: 'crowd' },
  { sky: ['#241604', '#b58a1c'], edge: '#ffe45c', tiles: ['#8a7410', '#b39a18', '#5a4a0c'], props: ['fire', 'flag', 'crowd', 'fire'], back: 'crowd' },
];
const BANNERS = [
  [4.3, 7.6, '5 LIVES', 'MISS = LOSE ONE'], [16, 18.4, 'FASTER!'], [23.5, 27.5, 'TRY THIS', 'ON THE BUS'],
  [31.6, 33, 'NOW HOLD'], [47.6, 49.8, 'THE BIG ONE'], [64, 66.5, 'QUICK ONES!'], [71, 75, 'KEEP A', 'STRAIGHT FACE'], [80, 82.5, 'LAST ROUND'],
];
const OR = '#ff8a24', CY = '#2fd0ff', K = .42;
/* Where things go on the 1080x1920 frame. 'tiktok' keeps everything that matters clear of the app's own
   buttons, measured from a phone screenshot: search bar above y 250, icons right of x 885 (below y 890),
   caption below y 1540, and about 52px cropped off each side. */
const LAYOUTS = {
  game: { CX: 540, HZ: 640, HIT: 1130, pelvis: [1408, 1], open: [205, 146, 370, 236, 516, 68], head: [165, 88], bar: 236, sub: [292, 42], one: [420, 180], two: [385, 512, 128], hold: [400, 168, 122, 492], drop: [400, 150], labels: [1636, 178, 46], count: [1690, 84, 1748], card: [240, 176, 430, 142, 116, 1040, 78] },
  tiktok: { CX: 478, HZ: 725, HIT: 1085, pelvis: [1306, .74], open: [350, 130, 494, 206, 620, 60], head: [308, 70], bar: 358, sub: [404, 38], one: [530, 158], two: [496, 606, 108], hold: [502, 146, 108, 590], drop: [520, 138], labels: [1478, 232, 46], count: [1478, 78, 0], card: [350, 150, 478, 112, 96, 942, 70] },
};
let { CX, HZ, HIT } = LAYOUTS.game;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const persp = z => 1 / (1 + K * z);
const gy = p => HZ + (HIT - HZ) * p;

/* ---------- drawing ---------- */
function makeRenderer(cv, layout = 'game') {
  const Y = LAYOUTS[layout];
  const g = cv.getContext('2d');
  let box = { l: 0, r: 1080, t: 0, b: 1920 };
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize(w, h, dpr = 1) {
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const s = Math.min(cv.width / 1080, cv.height / 1920), ox = (cv.width - 1080 * s) / 2, oy = (cv.height - 1920 * s) / 2;
    g.setTransform(s, 0, 0, s, ox, oy);
    box = { l: -ox / s, r: 1080 + ox / s, t: -oy / s, b: 1920 + oy / s };
  }
  const path = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
  const poly = (pts, fill) => { path(pts); g.closePath(); g.fillStyle = fill; g.fill(); };
  // Neon = wide faint strokes under a thin bright one. Much cheaper than shadowBlur.
  function neon(col, w, a = 1) {
    const ga = g.globalAlpha; g.strokeStyle = col; g.lineJoin = g.lineCap = 'round';
    for (const [m, o] of [[5, .1], [2.8, .2], [1, 1]]) { g.globalAlpha = ga * a * o; g.lineWidth = w * m; g.stroke(); }
    g.globalAlpha = ga;
  }
  const circ = (x, y, r, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); };
  const glow = (x, y, r, col, a) => {
    const ga = g.globalAlpha, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'transparent');
    g.globalAlpha = ga * a; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = ga;
  };
  function text(s, x, y, size, col = '#fff', o = {}) {
    g.save(); g.translate(x, y); g.scale(o.s || 1, o.s || 1); g.globalAlpha *= o.a ?? 1;
    g.font = `italic 800 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (o.out !== 0) { g.strokeStyle = o.out || '#4a0f3c'; g.lineWidth = size * .16; g.strokeText(s, 0, size * .035); }
    g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
  }

  /* roadside props, drawn at the origin with their feet on y = 0 */
  const PROP = {
    speaker(n, bt) { g.fillStyle = '#160a2b'; g.fillRect(-85, -330, 170, 330); g.beginPath(); g.rect(-85, -330, 170, 330); neon('#a06bff', 5);
      const k = 1 + .1 * Math.exp(-5 * (bt % 1)); for (const [y, r, c] of [[-250, 42, CY], [-110, 64, OR]]) { circ(0, y, r * k); neon(c, 6); circ(0, y, r * .4 * k); g.fillStyle = c; g.fill(); } },
    crowd(n, bt) { for (let i = 0; i < 4; i++) { const x = -105 + i * 70, c = ['#ff4fb0', '#4de8ff', '#7dff8a', '#ffb13d'][(i + n * 3 & 3)], j = 14 * Math.abs(Math.sin(Math.PI * (bt + i * .13)));
        g.fillStyle = '#0c0718'; g.beginPath(); g.roundRect(x - 27, -110 - j, 54, 112 + j, 20); g.fill(); neon(c, 4); circ(x, -138 - j, 22); g.fillStyle = '#0c0718'; g.fill(); neon(c, 4);
        path([[x - 24, -96 - j], [x - 36, -190 - j * 1.5]]); neon(c, 5); path([[x + 24, -96 - j], [x + 34, -194 - j * 1.5]]); neon(c, 5); } },
    flag(n, bt) { path([[0, 0], [0, -360]]); neon('#fff', 5); g.beginPath(); g.moveTo(0, -360);
      for (let i = 0; i <= 8; i++) g.lineTo(i * 26, -360 + 10 * Math.sin(i * .8 - bt * 3)); for (let i = 8; i >= 0; i--) g.lineTo(i * 26, -230 + 10 * Math.sin(i * .8 - bt * 3)); g.closePath(); g.fillStyle = '#ff3f86'; g.fill();
      g.save(); g.translate(104, -292); g.scale(.34, .34); blob(0, 0, 0); g.restore(); },
    house(n) { g.fillStyle = '#120d1d'; g.fillRect(-150, -390, 300, 390); g.strokeStyle = '#30213d'; g.lineWidth = 3; for (let y = -360; y < 0; y += 40) { path([[-150, y], [150, y]]); g.stroke(); }
      g.beginPath(); g.rect(-150, -390, 300, 390); neon('#ffb13d', 4); g.fillStyle = '#ffd477'; for (const x of [-105, 30]) { g.fillRect(x, -345, 75, 85); }
      g.strokeStyle = '#120d1d'; g.lineWidth = 7; for (const x of [-67, 67]) { path([[x, -345], [x, -260]]); g.stroke(); path([[x - 38, -302], [x + 38, -302]]); g.stroke(); } text(n % 3 ? 'SQUEEZE' : 'LET GO', 0, -165, 74, n % 3 ? CY : '#ff6fc0', { out: '#0a1a2b' }); },
    bin() { poly([[-46, -135], [46, -135], [36, 0], [-36, 0]], '#5b6a86'); g.strokeStyle = '#33405a'; g.lineWidth = 6; for (const x of [-20, 0, 20]) { path([[x, -120], [x * .8, -10]]); g.stroke(); } g.fillStyle = '#8493b0'; g.beginPath(); g.roundRect(-56, -156, 112, 24, 9); g.fill(); g.fillRect(-14, -170, 28, 16); },
    lights() { path([[0, 0], [0, -470]]); neon('#cfe', 6); g.fillStyle = '#122'; g.fillRect(-95, -560, 190, 100); for (let i = 0; i < 8; i++) { const x = -68 + (i % 4) * 45, y = -535 + (i >> 2) * 48; glow(x, y, 50, '#fff', .5); circ(x, y, 15); g.fillStyle = '#fff'; g.fill(); } },
    planet() { const q = g.createLinearGradient(-90, -400, 90, -220); q.addColorStop(0, '#ffb36b'); q.addColorStop(1, '#a3307a'); circ(0, -310, 95); g.fillStyle = q; g.fill(); g.beginPath(); g.ellipse(0, -310, 165, 34, -.3, .25, 2.9); neon('#6fd8ff', 7); },
    rock() { poly([[-85, -260], [-20, -330], [70, -300], [95, -220], [30, -150], [-60, -170]], '#5a4a86'); poly([[-20, -330], [70, -300], [95, -220], [10, -240]], '#7f6bb5'); },
    guitar(n, bt) { g.save(); g.translate(0, -200); g.rotate((n & 1 ? -1 : 1) * .35 + .08 * Math.sin(bt * Math.PI)); g.fillStyle = '#2b1746'; g.fillRect(-11, -250, 22, 230); const s = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + .3, r = i & 1 ? 52 : 118; s.push([Math.cos(a) * r, 50 + Math.sin(a) * r]); } poly(s, '#ff5a86'); path([...s, s[0]]); neon('#ffc07a', 5); g.fillStyle = '#2b1746'; g.fillRect(-32, 18, 64, 14); g.fillRect(-32, 58, 64, 14); poly([[-24, -250], [24, -250], [34, -305], [-14, -290]], '#ff5a86'); g.restore(); },
    fire(n, bt) { for (const [w, h, c] of [[70, 330, '#ff5a1f'], [48, 240, '#ffa42b'], [26, 140, '#fff0a0']]) { const s = 1 + .16 * Math.sin(bt * 5 + n * 2 + w), l = 18 * Math.sin(bt * 4 + n); g.beginPath(); g.moveTo(-w, 0); g.bezierCurveTo(-w * 1.3, -h * .45, -w * .1, -h * .5, l, -h * s); g.bezierCurveTo(w * .3, -h * .5, w * 1.3, -h * .45, w, 0); g.closePath(); g.fillStyle = c; g.fill(); } glow(0, -130, 260, '#ff7a1f', .35); },
  };

  /* the mascot: a bladder with feelings. s = squeeze 0..1 */
  function blob(x, y, s, blink) {
    g.save(); g.translate(x, y); g.scale(1 + .1 * s, 1 - .08 * s);
    g.beginPath(); g.moveTo(0, 92); g.bezierCurveTo(-46, 88, -98, 40, -92, -14); g.bezierCurveTo(-86, -74, -40, -88, 0, -84); g.bezierCurveTo(40, -88, 86, -74, 92, -14); g.bezierCurveTo(98, 40, 46, 88, 0, 92); g.closePath();
    const q = g.createLinearGradient(-50, -90, 50, 95); q.addColorStop(0, '#fff08a'); q.addColorStop(.55, '#ffc928'); q.addColorStop(1, '#ee8a12'); g.fillStyle = q; g.fill(); g.strokeStyle = '#fff6c8'; g.lineWidth = 5; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-45, -48, 20, 11, -.6, 0, 7); g.fill();
    g.fillStyle = '#ff7a5c'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * 60, 18, 14, 9, 0, 0, 7); g.fill(); }
    g.strokeStyle = g.fillStyle = '#3a1608'; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round';
    for (const e of [-1, 1]) if (s > .5) { path([[e * 44, -18], [e * 20, -4], [e * 44, 10]]); g.stroke(); } else if (blink) { path([[e * 22, -4], [e * 42, -4]]); g.stroke(); } else { circ(e * 32, -5, 11, 14); g.fill(); g.fillStyle = '#fff'; circ(e * 32 + 4, -10, 4); g.fill(); g.fillStyle = '#3a1608'; }
    if (s > .5) { g.beginPath(); g.roundRect(-20, 24, 40, 17, 6); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 5; g.stroke(); path([[0, 25], [0, 40]]); g.stroke(); } else { g.lineWidth = 7; g.beginPath(); g.arc(0, 18, 15, .25, Math.PI - .25); g.stroke(); }
    g.restore();
  }
  function wing() { g.beginPath(); g.moveTo(-34, -78); g.bezierCurveTo(-90, -150, -200, -185, -262, -120); g.bezierCurveTo(-292, -80, -262, -5, -212, 22); g.bezierCurveTo(-178, 42, -196, 84, -172, 122); g.bezierCurveTo(-150, 168, -96, 186, -46, 170); g.bezierCurveTo(-18, 160, -18, 132, -44, 128); g.bezierCurveTo(-96, 124, -132, 92, -136, 44); g.bezierCurveTo(-138, -10, -96, -40, -34, -78); g.closePath(); }
  function pelvis(beat, s) {
    g.save(); g.translate(CX, Y.pelvis[0]); g.scale(Y.pelvis[1], Y.pelvis[1]);
    glow(0, 10, 330, '#ffb13d', .15 + .3 * s);
    if (s > .15) for (let i = 0; i < 12; i++) { // crackle
      const a = i * Math.PI / 6 + .2, r = 275 + 20 * hash(i + Math.floor(beat * 6)), pts = []; for (let k = 0; k < 4; k++) pts.push([Math.cos(a) * (r + k * 20) + 14 * (hash(i * 7 + k + Math.floor(beat * 6) * 3) - .5), Math.sin(a) * (r * .7 + k * 18)]);
      path(pts); neon(Math.cos(a) < 0 ? '#ffc48a' : '#a8ecff', 3.5, s); }
    poly([[-36, -92], [36, -92], [22, 8], [0, 34], [-22, 8]], '#221636'); path([[-36, -92], [36, -92], [22, 8], [0, 34], [-22, 8], [-36, -92]]); neon('#f4e9ff', 4);
    for (const e of [1, -1]) { g.save(); g.translate(-e * 9 * s, 0); g.scale(e, 1); wing(); const q = g.createLinearGradient(-260, -150, -60, 170); q.addColorStop(0, e > 0 ? '#8a3f0c' : '#0c6a8a'); q.addColorStop(1, e > 0 ? '#331404' : '#042a3a'); g.fillStyle = q; g.fill(); neon(s > .6 ? '#fff' : e > 0 ? OR : CY, 7); g.restore(); }
    const mid = 150 - 128 * s; // the hammock: this is the pelvic floor
    g.beginPath(); g.moveTo(-140, 62); g.quadraticCurveTo(0, 62 + (mid - 62) * 2, 140, 62); neon('#ff5fa8', 18); g.strokeStyle = '#ffd0e4'; g.lineWidth = 5; g.setLineDash([16, 14]); g.stroke(); g.setLineDash([]);
    blob(0, mid - 98, s, beat % 7 < .18);
    g.restore();
  }

  function scene(ti, beat) {
    const T = THEMES[ti], { l, r, t, b } = box, W = r - l, pulse = Math.exp(-4 * (((beat % 1) + 1) % 1)) * (calm ? 0 : 1);
    let q = g.createLinearGradient(0, Math.max(t, 0), 0, HZ); q.addColorStop(0, T.sky[0]); q.addColorStop(1, T.sky[1]); g.fillStyle = q; g.fillRect(l, t, W, HZ - t + 2);
    g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { g.globalAlpha = .15 + .5 * hash(i + .5); const x = l + hash(i) * W; g.fillRect(x, t + hash(i + 99) * (HZ - 260 - t), 3, 3); } g.globalAlpha = 1;
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .3 + .1 * Math.sin(beat * .4 + i); g.globalAlpha = .07 + .05 * pulse; poly([[CX, HZ], [CX + Math.cos(a - .04) * 1500, HZ + Math.sin(a - .04) * 1500], [CX + Math.cos(a + .04) * 1500, HZ + Math.sin(a + .04) * 1500]], i & 1 ? CY : T.edge); } g.globalAlpha = 1;
    const sr = 255 + 10 * pulse; glow(CX, HZ - 120, 560, T.edge, .4); q = g.createLinearGradient(0, HZ - 380, 0, HZ); q.addColorStop(0, '#ffe08a'); q.addColorStop(1, '#ff5a6e'); g.save(); g.beginPath(); g.rect(l, t, W, HZ - t); g.clip(); circ(CX, HZ - 120, sr); g.clip(); g.fillStyle = q; g.fillRect(CX - 300, HZ - 420, 600, 420); g.fillStyle = T.sky[1]; for (let i = 0; i < 6; i++) g.fillRect(CX - 300, HZ - 170 + i * 30, 600, 3 + i * 2.2); g.restore();
    if (T.back === 'city') for (let i = Math.floor(l / 90); i < r / 90; i++) { const h = 90 + 170 * hash(i + 3), x = i * 90; if (Math.abs(x + 40 - CX) < 90) continue; g.fillStyle = '#0c0a18'; g.fillRect(x, HZ - h, 82, h); g.fillStyle = '#ffc861'; for (let k = 0; k < 12; k++) if (hash(i * 13 + k) > .55) g.fillRect(x + 12 + (k % 3) * 22, HZ - h + 16 + (k / 3 | 0) * 30, 12, 15); }
    else if (T.back === 'hills') { const p = [[l, HZ]]; for (let x = l; x <= r + 60; x += 60) p.push([x, HZ - 25 - 65 * hash(Math.round(x / 60))]); p.push([r + 60, HZ]); poly(p, '#160a3a'); }
    else { g.fillStyle = '#12081f'; g.beginPath(); g.moveTo(l, HZ - 190); g.quadraticCurveTo(CX, HZ - 90, r, HZ - 190); g.lineTo(r, HZ); g.lineTo(l, HZ); g.fill(); for (let i = 0; i < 260; i++) { const x = l + hash(i + 7) * W, d = Math.abs(x - CX) / (W / 2), top = HZ - 135 - 50 * d * d; g.fillStyle = ['#ff6fc0', '#6fe0ff', '#ffd23e', '#fff'][i & 3]; g.globalAlpha = .35 + .5 * hash(i + Math.floor(beat)); g.fillRect(x, top + hash(i + 50) * (HZ - top), 5, 5); } g.globalAlpha = 1; }
    // ground: checker tiles that change colour on the beat
    g.fillStyle = T.tiles[2]; g.fillRect(l, HZ, W, b - HZ);
    const cols = Math.min(9, Math.ceil(W / 2 / 230) + 4), bf = Math.floor(beat);
    for (let n = Math.floor(beat) + 14; n >= bf - 2; n--) { const z0 = Math.max(n - beat, -1.75), z1 = n + 1 - beat; if (z1 <= -1.75) continue; const a = persp(z0), c = persp(z1);
      for (let i = -cols; i < cols; i++) { const x0 = i * 260, x1 = x0 + 250; g.globalAlpha = clamp(c * 1.7); poly([[CX + x0 * a, gy(a)], [CX + x1 * a, gy(a)], [CX + x1 * c, gy(c) + 2], [CX + x0 * c, gy(c) + 2]], T.tiles[Math.floor(hash(n * 17 + i * 5 + bf) * 3)]); } } g.globalAlpha = 1;
    // road
    const nr = 4, R = 390; q = g.createLinearGradient(0, HZ, 0, HIT); q.addColorStop(0, 'rgba(12,6,24,.75)'); q.addColorStop(1, 'rgba(6,4,14,.96)');
    poly([[CX - 4, HZ], [CX + 4, HZ], [CX + R * nr, gy(nr)], [CX - R * nr, gy(nr)]], q);
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 3; for (let n = Math.ceil(beat - 1.5); n < beat + 14; n++) { const p = persp(n - beat); path([[CX - R * p, gy(p)], [CX + R * p, gy(p)]]); g.stroke(); } path([[CX, HZ], [CX, b]]); g.stroke();
    for (const e of [-1, 1]) { path([[CX, HZ], [CX + e * R * nr, gy(nr)]]); neon(T.edge, 8); }
    // props, far to near
    for (let n = Math.ceil((beat + 13) / 1.5); n * 1.5 > beat - 1.5; n--) { const p = persp(n * 1.5 - beat); for (const e of [-1, 1]) { const m = n + (e > 0 ? 2 : 0), off = 640 + 190 * hash(n * 3 + e); for (const o of W > 1500 ? [off + 620, off] : [off]) { const x = CX + e * o * p; if (x < l - 300 * p || x > r + 300 * p) continue; g.save(); g.globalAlpha = clamp((p - .14) * 9); g.translate(x, gy(p)); g.scale(p, p); PROP[T.props[(o === off ? m : m + 1) & 3]](n, beat); g.restore(); } } }
    q = g.createLinearGradient(0, 1150, 0, 1760); q.addColorStop(0, 'transparent'); q.addColorStop(1, 'rgba(3,2,8,.94)'); g.fillStyle = q; g.fillRect(l, 1150, W, b - 1150);
    q = g.createLinearGradient(0, t, 0, 420); q.addColorStop(0, 'rgba(3,2,10,.8)'); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.fillRect(l, t, W, 420 - t);
  }

  const LX = 178;
  const disc = (x, y, s) => { circ(x, y + 14 * s, 100 * s, 50 * s); g.fillStyle = '#7a3204'; g.fill(); circ(x, y, 100 * s, 50 * s); g.fillStyle = OR; g.fill(); circ(x, y, 74 * s, 36 * s); g.fillStyle = '#140a06'; g.fill(); circ(x, y, 38 * s, 18 * s); g.fillStyle = '#fff'; g.fill(); };
  const block = (x, y, s) => { g.fillStyle = '#065a78'; g.fillRect(x - 96 * s, y - 34 * s, 192 * s, 96 * s); g.fillStyle = CY; g.fillRect(x - 96 * s, y - 50 * s, 192 * s, 96 * s); g.fillStyle = '#04141c'; g.fillRect(x - 70 * s, y - 34 * s, 140 * s, 64 * s); g.fillStyle = '#fff'; g.fillRect(x - 34 * s, y - 17 * s, 68 * s, 30 * s); };

  /* S.song swaps in a chart from songs.js: its own rounds, banners, title and end beat.
     S: {notes, judged(i, beat) -> {b, ok, holding} | null, squeeze, title, hearts, card} */
  function draw(beat, S) {
    ({ CX, HZ, HIT } = Y); const { l, r, t, b } = box, END = S.song?.end ?? DEFAULT_END, rounds = S.song?.rounds ?? [0, 16, 32, 48, 64, 80], banners = S.song?.banners ?? BANNERS;
    let ti = 0; while (ti < 5 && beat >= rounds[ti + 1]) ti++; const into = beat - rounds[ti], th = i => (i + (S.song?.theme ?? 0)) % 6;
    if (ti && into < .9 && beat < END && !calm) { scene(th(ti - 1), beat); const R = ease(into / .9) * Math.hypot(r - l, b - t) * .75; g.save(); circ(CX, HIT - 200, R); g.clip(); scene(th(ti), beat); g.restore(); circ(CX, HIT - 200, R); neon('#fff', 10); } else scene(th(ti), beat);
    // targets
    const last = [null, null]; let holding = null;
    S.notes.forEach((n, i) => { const j = S.judged(i, beat); if (j) { if (j.b <= beat) last[n.len ? 1 : 0] = j; if (n.len && j.ok && beat < n.b + n.len) holding = n; } });
    for (const k of [0, 1]) {
      const x = CX + (k ? LX : -LX), c = k ? CY : OR, j = last[k], d = j ? beat - j.b : 9, on = j && j.ok ? Math.max(Math.exp(-3.5 * d), k && holding ? .85 : 0) : 0;
      const shape = (m, my = m) => { if (k) { g.beginPath(); g.roundRect(x - 118 * m, HIT - 64 * my, 236 * m, 128 * my, 8 * m); } else circ(x, HIT, 124 * m, 66 * my); };
      if (on > .03) { g.globalAlpha = on * .5; poly([[x - 105, HIT], [x + 105, HIT], [CX + (x - CX) * .2 + 20, gy(.2)], [CX + (x - CX) * .2 - 20, gy(.2)]], c); g.globalAlpha = 1; }
      shape(1); g.fillStyle = 'rgba(4,3,10,.85)'; g.fill(); if (on > .03) { g.globalAlpha = on; g.fillStyle = k ? '#8fe6ff' : '#ffb35c'; g.fill(); g.globalAlpha = 1; } neon(j && !j.ok && d < 1 ? '#ff3355' : c, 7);
      if (j && j.ok && d < 1) { shape(1 + d * .6); neon('#fff', 7, 1 - d); for (let i = 0; i < 12; i++) { const a = hash(i + j.b) * 6.28, v = 120 + 230 * hash(i * 3 + j.b); g.globalAlpha = 1 - d; g.fillStyle = ['#ffd23e', '#ff6fc0', c][i % 3]; const px = x + Math.cos(a) * v * d, py = HIT + 60 + Math.sin(a) * v * .7 * d + 160 * d * d; g.save(); g.translate(px, py); g.rotate(a + d * 4); g.fillRect(-8, -8, 16, 16); g.restore(); } g.globalAlpha = 1; }
      if (j && !j.ok && d < 1.2) text('MISS', x, HIT - 90 - 40 * d, 70, '#ff4d6d', { a: 1.2 - d, out: '#2a0010' });
    }
    // notes, far to near
    for (let i = S.notes.length - 1; i >= 0; i--) {
      const n = S.notes[i], z = n.b - beat, j = S.judged(i, beat); if (z > 11 || z + n.len < -.7) continue; const fade = clamp((11 - z) / 2), side = n.len ? 1 : -1;
      if (n.len) { const z0 = j && j.ok ? Math.max(z, 0) : Math.max(z, -1), z1 = Math.min(z + n.len, 12); if (z1 > z0) { const a = persp(z0), c = persp(z1), ax = CX + LX * a, cx = CX + LX * c; g.globalAlpha = fade * (j && !j.ok ? .25 : .9); poly([[ax - 52 * a, gy(a)], [ax + 52 * a, gy(a)], [cx + 52 * c, gy(c)], [cx - 52 * c, gy(c)]], '#1592c4'); poly([[ax - 20 * a, gy(a)], [ax + 20 * a, gy(a)], [cx + 20 * c, gy(c)], [cx - 20 * c, gy(c)]], '#c4f3ff');
          if (z + n.len < 12) { g.fillStyle = '#ff6fc0'; g.fillRect(cx - 100 * c, gy(c) - 9 * c, 200 * c, 18 * c); if (c > .3) text('LET GO', cx, gy(c) - 42 * c, 52 * c, '#ffb0dc', { out: '#3a0826' }); } g.globalAlpha = 1; } }
      if (j || z < -.7) continue; const p = persp(z), lift = 26 * p; g.globalAlpha = fade * (z < 0 ? clamp(1 + z / .7) : 1); (n.len ? block : disc)(CX + side * LX * p, gy(p) - lift, p); g.globalAlpha = 1;
    }
    pelvis(beat, S.squeeze);
    // labels and counter
    if (S.squeeze !== undefined) { text('QUICK', CX - Y.labels[1], Y.labels[0], Y.labels[2], OR, { out: '#1c0b02' }); text('HOLD', CX + Y.labels[1], Y.labels[0], Y.labels[2], CY, { out: '#02141c' }); }
    const left = S.notes.filter(n => n.b > beat).length; if (beat < END) { if (Y.count[2]) { text(left, CX, Y.count[0], Y.count[1]); text('SQUEEZES LEFT', CX, Y.count[2], 34, '#ffc9ea'); } else text(`${left} LEFT`, CX, Y.count[0], Y.count[1]); }
    if (S.hearts != null) for (let i = 0; i < 5; i++) heart(CX + (i - 2) * 74, 1812, i < S.hearts ? 1 : 0);
    if (S.bare) return;
    // heading
    if (beat < 3.8) { const s = calm ? 1 : 1 + .04 * Math.exp(-4 * (((beat % 1) + 1) % 1)), a = clamp((3.8 - beat) * 3); const o = Y.open; text('SQUEEZE YOUR', CX, o[0], o[1], '#fff', { s, a }); text('KEGELS', CX, o[2], o[3], '#ffd23e', { s, a }); text(S.song?.tag ?? 'THE ONES THAT STOP A PEE', CX, o[4], o[5], CY, { a, out: '#04202c' }); }
    else if (beat < END) {
      text('SQUEEZE YOUR KEGELS', CX, ...Y.head); const w = 620, x0 = CX - w / 2, k = beat / END; g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x0, Y.bar, w, 6); g.fillStyle = '#ffd23e'; g.fillRect(x0, Y.bar, w * k, 6); g.fillStyle = '#fff'; for (let i = 1; i < 6; i++) g.fillRect(x0 + w * rounds[i] / END - 2, Y.bar - 8, 4, 22); g.save(); g.translate(x0 + w * k, Y.bar + 2); g.scale(.22, .22); blob(0, 0, 0); g.restore();
      text(S.song?.title ?? `ROUND ${ti + 1} OF 6`, CX, ...Y.sub, '#ffe2b0');
      const rel = S.notes.find(n => n.len && beat >= n.b + n.len && beat < n.b + n.len + 1.7), cur = S.notes.find(n => n.len && beat >= n.b && beat < n.b + n.len);
      const bn = banners.find(x => beat >= x[0] && beat < x[1]);
      if (cur) { const f = 1 - (beat - cur.b) / cur.len, w = cur.len <= 4 && S.song?.words, half = !w && f < .55; text(w ? w.hold : half ? 'KEEP BREATHING' : 'HOLD IT!', CX, Y.hold[0], half ? Y.hold[2] : Y.hold[1], '#fff'); const hy = Y.hold[3]; g.fillStyle = '#0b0714'; g.beginPath(); g.roundRect(CX - 330, hy, 660, 40, 20); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); const q = g.createLinearGradient(CX - 320, 0, CX + 320, 0); q.addColorStop(0, '#ff3f6e'); q.addColorStop(.5, '#ffd23e'); q.addColorStop(1, '#5ff08a'); g.fillStyle = q; g.beginPath(); g.roundRect(CX - 322, hy + 8, Math.max(24, 644 * f), 24, 12); g.fill(); }
      else if (rel && !bn?.[4]) { const d = beat - rel.b - rel.len; text(rel.len <= 4 && S.song?.words?.drop || 'LET IT DROP', CX, Y.drop[0] + 26 * ease(d), Y.drop[1], '#ffb0dc', { a: clamp((1.7 - d) * 3) }); }
      else if (bn) { const s = .7 + .3 * ease((beat - bn[0]) * 5), a = clamp((bn[1] - beat) * 4); text(bn[2], CX, bn[3] ? Y.two[0] : Y.one[0], bn[3] ? Y.two[2] : Y.one[1], '#fff', { s, a }); if (bn[3]) text(bn[3], CX, Y.two[1], Y.two[2], '#ffd23e', { s, a }); }
    } else if (S.card === 'app') {
      appCard(beat, S, (beat - END) * 60 / (S.song?.bpm ?? S.bpm ?? 120));
    } else if (S.card) {
      g.fillStyle = 'rgba(3,2,10,.62)'; g.fillRect(l, t, r - l, b - t); const c0 = Y.card, h = c0[4], z = h / 116; text('LIVES LEFT?', CX, c0[0], c0[1]);
      RANKS.forEach(([n, nm, c], i) => { const a = ease((beat - END - .4 - i * .5) * 3), y = c0[2] + i * c0[3]; g.globalAlpha = a; g.fillStyle = 'rgba(10,7,24,.92)'; g.beginPath(); g.roundRect(CX - 350, y - h / 2, 700, h, 14); g.fill(); g.strokeStyle = c; g.lineWidth = 5; g.stroke(); text(n, CX - 262, y + 4, 96 * z, c, { out: 0 }); text(nm.toUpperCase(), CX - 160, y + 4, 78 * z, '#fff', { out: 0, align: 'left' }); g.globalAlpha = 1; });
      text('COMMENT YOUR SCORE', CX, c0[5], c0[6], '#ffd23e', { a: ease((beat - END - 2.6) * 3) });
      pelvis(beat, S.squeeze);
    }
  }
  /* the ending that promotes the app in place of the score. t is seconds since the last squeeze. S.icon is the app's icon */
  function appCard(beat, S, t) {
    const { l, r, t: top, b } = box, pop = (at, d = .35) => { const k = clamp((t - at) / d); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; }, pulse = calm ? 0 : Math.exp(-5 * (((beat % 1) + 1) % 1));
    g.globalAlpha = ease(t / .35); const q = g.createLinearGradient(0, top, 0, b); q.addColorStop(0, '#2a0a4a'); q.addColorStop(.6, '#8a1288'); q.addColorStop(1, '#1a0533'); g.fillStyle = q; g.fillRect(l, top, r - l, b - top);
    for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 + beat * .03; g.globalAlpha = .09 * ease(t / .5); poly([[CX, 655], [CX + Math.cos(a) * 1900, 655 + Math.sin(a) * 1900], [CX + Math.cos(a + .2) * 1900, 655 + Math.sin(a + .2) * 1900]], '#ffd23e'); } g.globalAlpha = 1;
    text('WANT MORE?', CX, 345, 140, '#fff', { s: pop(.1), a: clamp(t * 6) });
    const k = pop(.25) * (1 + .025 * pulse), w = 400; if (k > 0) { g.save(); g.translate(CX, 655); g.scale(k, k); glow(0, 0, 330, '#ffd23e', .5); g.beginPath(); g.roundRect(-w / 2, -w / 2, w, w, 90); g.save(); g.clip(); if (S.icon) g.drawImage(S.icon, -w / 2, -w / 2, w, w); g.restore(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
    text('KEGEL HEROES', CX, 970, 152, '#ffd23e', { s: pop(.5), a: clamp((t - .45) * 6) });
    text('24 ORIGINAL SONGS. FIRST ONE FREE', CX, 1074, 60, '#fff', { a: clamp((t - .8) * 4) });
    // the App Store search bar, typing the name
    const a = clamp((t - 1.1) * 5), y = 1230, hw = 385; g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(CX - hw, y - 56, 2 * hw, 112, 56); g.fill();
    g.strokeStyle = '#7a6a8a'; g.lineWidth = 9; g.lineCap = 'round'; circ(CX - hw + 66, y - 6, 20); g.stroke(); path([[CX - hw + 81, y + 10], [CX - hw + 97, y + 26]]); g.stroke(); g.globalAlpha = 1;
    const word = 'kegel heroes', n = Math.floor(clamp((t - 1.3) / .9) * word.length); if (a) { text(word.slice(0, n), CX - hw + 130, y + 4, 78, '#1a0b33', { align: 'left', out: 0, a }); if (t < 2.4 && (t * 2.5) % 1 < .55) { g.font = 'italic 800 78px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillStyle = '#ff3f86'; g.fillRect(CX - hw + 138 + g.measureText(word.slice(0, n)).width, y - 34, 6, 68); } }
    text('ON THE APP STORE', CX, 1380, 116, CY, { s: 1 + .03 * pulse, a: clamp((t - 2.1) * 4), out: '#04202c' });
  }
  function heart(x, y, on) { g.beginPath(); g.moveTo(x, y + 24); g.bezierCurveTo(x - 46, y - 8, x - 22, y - 38, x, y - 14); g.bezierCurveTo(x + 22, y - 38, x + 46, y - 8, x, y + 24); g.closePath(); g.fillStyle = on ? '#ff3f6e' : 'rgba(10,6,20,.8)'; g.fill(); g.strokeStyle = on ? '#ffd0dc' : '#7a6a8a'; g.lineWidth = 4; g.stroke(); }
  return { draw, resize };
}

/* what a perfect run looks like: used by follow-along, the menu and the video */
function autoSqueeze(notes, beat) {
  let s = 0; for (const n of notes) { const d = beat - n.b; if (d < -.15 || d > n.len + 1) continue; const len = n.len || .28; s = Math.max(s, ease((d + .12) / .16) * (1 - ease((d - len) / .5))); } return s;
}

/* ---------- music: original, synthesised, built around the chart ---------- */
async function renderSong(L, sr = 44100) {
  const spb = 60 / L.bpm, C = new OfflineAudioContext(2, Math.ceil((TOTAL * spb + 1) * sr), sr), T = b => b * spb;
  const out = C.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; const master = C.createGain(); master.gain.value = .62; out.connect(master).connect(C.destination);
  const gain = (v, to = out) => { const n = C.createGain(); n.gain.value = v; n.connect(to); return n; };
  const nb = C.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = hash(i * .731) * 2 - 1;
  const ib = C.createBuffer(2, sr * 1.8, sr); for (let c = 0; c < 2; c++) { const d = ib.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (hash(i * .37 + c * 91) * 2 - 1) * Math.pow(1 - i / d.length, 3); }
  const rev = C.createConvolver(); rev.buffer = ib; rev.connect(gain(.32));
  const shaper = C.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) cv[i] = Math.tanh((i / 512 - 1) * 7); shaper.curve = cv; shaper.oversample = '2x';
  const cab = C.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3400; const gt = gain(.2); shaper.connect(cab).connect(gt); gt.connect(rev);
  const lead = gain(.2); lead.connect(rev);
  const env = (p, t, a, v, d) => { p.setValueAtTime(.0001, t); p.linearRampToValueAtTime(v, t + a); p.exponentialRampToValueAtTime(.0001, t + a + d); };
  function osc(type, f, t, d, v, to, a = .005, det = 0) { const o = C.createOscillator(), e = C.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; env(e.gain, t, a, v, d); o.connect(e).connect(to); o.start(t); o.stop(t + a + d + .05); return o; }
  function noise(t, d, v, type, f, to = out, q = .8) { const s = C.createBufferSource(), fl = C.createBiquadFilter(), e = C.createGain(); s.buffer = nb; fl.type = type; fl.frequency.value = f; fl.Q.value = q; env(e.gain, t, .002, v, d); s.connect(fl).connect(e).connect(to); s.start(t, (t * 7) % 1); s.stop(t + d + .05); }
  const kick = (b, v = 1) => { const o = osc('sine', 150, T(b), .3, v, out, .002); o.frequency.setValueAtTime(150, T(b)); o.frequency.exponentialRampToValueAtTime(44, T(b) + .13); noise(T(b), .03, .3 * v, 'lowpass', 1200); };
  const clap = (b, v = .8) => { for (const o of [0, .012, .026]) { noise(T(b) + o, .13, v * .55, 'bandpass', 1500); } noise(T(b) + .02, .22, v * .45, 'bandpass', 1900, rev); };
  const hat = (b, v = .14) => noise(T(b), .04, v, 'highpass', 8000), crash = b => { noise(T(b), 1.5, .3, 'highpass', 4500); noise(T(b), 1.2, .15, 'highpass', 3000, rev); };
  const E = 82.41, st = n => E * 2 ** (n / 12);
  const chord = (b, n, d, v = .3) => { for (const k of [0, 7, 12]) for (const x of [-7, 7]) osc('sawtooth', st(n + k), T(b), d * spb, v, shaper, .004, x); osc('triangle', st(n - 12), T(b), d * spb, .4, out); };
  const prog = [0, 3, 5, 0, 0, -2, -4, -2]; // E G A E | E D C D
  for (let bar = 0; bar < 24; bar++) {
    const b = bar * 4, r = bar >> 2, n = prog[bar % 8];
    if (bar % 4 === 0) crash(b);
    if (r === 0) { kick(b); kick(b + 1.5, .8); clap(b + 1); clap(b + 3); if (bar) { kick(b + 2); osc('triangle', st(n), T(b), spb * 1.6, .35, out); chord(b + 2.5, n, .7, .2); } }
    else if (r === 3) { kick(b); kick(b + 2, .6); clap(b + 3, .4); osc('triangle', st(n - 12), T(b), spb * 3.6, .5, out); for (let i = 0; i < 8; i++) osc('square', st(24 + n + [0, 7, 12, 15, 19, 15, 12, 7][i]), T(b + i / 2), .16, .1, lead); }
    else { const full = r > 3; kick(b); kick(b + 2); if (full || bar & 1) kick(b + 2.5, .7); if (full) kick(b + .75, .6); clap(b + 1); clap(b + 3); for (let i = 0; i < 8; i++) hat(b + i / 2, i & 1 ? .16 : .09);
      if (r === 2) { chord(b, n, 3.4, .3); } else for (const [o, d] of full ? [[0, .45], [.5, .4], [1, .3], [1.5, .8], [2.5, .4], [3, .3], [3.5, .5]] : [[0, .8], [1.5, .4], [2, .8], [3.5, .4]]) chord(b + o, full && o === 3 ? n + 3 : n, d); }
    if (bar % 4 === 3) for (let i = 0; i < 4; i++) noise(T(b + 3 + i / 4), .12, .25 + i * .08, 'lowpass', 900 - i * 120);
  }
  crash(END); kick(END); chord(END, 0, 6, .32); clap(END);
  // the cues: a bright stab on every quick one, a rising tone for a hold, a sigh when you let go
  const pent = [24, 27, 29, 31, 34, 31, 29, 27]; let k = 0;
  for (const n of chartOf(L)) { const t = T(n.b);
    if (!n.len) { const f = st(pent[k++ % 8]); osc('sawtooth', f, t, .22, .5, lead, .004, -6); osc('square', f * 2, t, .14, .22, lead); }
    else { const d = n.len * spb, e = gain(0, lead); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(.42, t + .08); e.gain.setValueAtTime(.42, t + d - .05); e.gain.linearRampToValueAtTime(.0001, t + d + .02); const f = C.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(4200, t + d); f.connect(e);
      for (const x of [-9, 0, 9]) { const o = C.createOscillator(); o.type = 'sawtooth'; o.detune.value = x; o.frequency.setValueAtTime(st(12), t); o.frequency.exponentialRampToValueAtTime(st(24), t + d); o.connect(f); o.start(t); o.stop(t + d + .05); }
      const s = osc('sine', st(24), t + d, .7, .7, lead, .01); s.frequency.setValueAtTime(st(24), t + d); s.frequency.exponentialRampToValueAtTime(st(5), t + d + .6); } }
  return C.startRendering();
}
