/* Slow breathing videos, for sleep and for anxiety. Same road as the game, but no scoring and no flashes.
   Drawing and sound are both functions of time, so a video can loop. Layout stays clear of TikTok's buttons. */
const onBeats = (bpm, first, plan) => plan.map(p => p.map(b => b === null ? null : first + b * 60 / bpm));
const BREATHS = {
  sleep: { title: ['Breathe yourself', 'to sleep'], sub: '4 in, 7 hold, 8 out', intro: 4, cycles: 4, count: true, dim: true,
    steps: [['in', 4, 'Breathe in'], ['hold', 7, 'Hold'], ['out', 8, 'Breathe out']],
    lines: ['Get comfy and close your eyes', 'Drop your shoulders', 'Unclench your jaw', 'Let the bed hold you'] },
  calm: { title: ['Feeling anxious?', 'Breathe with me'], sub: 'In, a bit more in, long sigh out', intro: 5, cycles: 5, count: false, dim: false,
    steps: [['in', 3, 'Breathe in'], ['in', 1.2, 'A bit more'], ['out', 6.8, 'Long sigh out']],
    lines: ['In through your nose', 'Drop your shoulders', 'Feel the bed under you', 'Unclench your hands', 'Stay for another round'] },
  /* Timed to TikTok's official 60-second sounds, so these come out silent. plan = [breath in, sip, breath out, end] in seconds, null = skip.
     Great Are You Lord: in on "breath in our lungs", out on "pour out our praise". 72.5 bpm, first beat at .052 */
  worship: { song: 'Great Are You Lord (Live) / Casting Crowns', title: ['Feeling anxious?', 'Breathe with me'], sub: 'Start with a big sigh out', intro: 5.85, fill: true, length: 59.9, dim: false,
    words: ['Breathe in', 'A bit more', 'Long sigh out'],
    plan: [[null, null, 7, 14], [14, 17.5, 19, 26], [26, 29.5, 31, 38], [38, 41.5, 43, 50], [50, 53.5, 55, 62], [62, 64.8, 66, 72.2]].map(p => p.map(b => b === null ? null : .052 + b * 60 / 72.5)),
    lines: ['', ['When I am afraid,', 'I will put my trust in you.', 'Psalm 56:3'], ['Be still, and know', 'that I am God.', 'Psalm 46:10'], ['Casting all your worries on him,', 'because he cares for you.', '1 Peter 5:7'], ['Peace I leave with you.', 'My peace I give to you.', 'John 14:27'], ['Let every thing that hath breath', 'praise the Lord.', 'Psalm 150:6']] },
  /* In during the gaps between the sung lines, out while she sings. 63.03 bpm, first beat at .734 */
  goodness: { song: 'Goodness of God (Live) / CeCe Winans', title: ['Anxious?', 'Take a minute'], sub: 'Out on every line she sings', intro: 5.49, length: 59.9, dim: false,
    words: ['Breathe in', 'A bit more', 'Long sigh out'],
    plan: [5, 13, 21, 29, 37, 45, 53].map(b => [b, b + 2, b + 3, b + 8].map(b => .734 + b * 60 / 63.03)),
    lines: ['Drop your shoulders', 'Unclench your hands', 'You are not alone', 'He is with you', 'Let Him carry it', 'One breath at a time', 'Stay for another round'] },
  /* Breaths start on the first beat of a bar. 62.54 bpm, first beat at .22 */
  oceans: { song: 'Oceans (Live from MSG) / Hillsong UNITED', title: ['Overwhelmed?', 'Breathe with me'], sub: 'In, a bit more in, long sigh out', intro: 4.06, length: 59.9, dim: false,
    words: ['Breathe in', 'A bit more', 'Long sigh out'],
    plan: [4, 16, 28, 40, 52].map(b => [b, b + 4, b + 5, Math.min(62.1, b + 12)].map(b => .22 + b * 60 / 62.54)),
    lines: [['When thou passest through the waters,', 'I will be with thee.', 'Isaiah 43:2'], ['He leadeth me beside', 'the still waters.', 'Psalm 23:2'], ['Be of good cheer; it is I;', 'be not afraid.', 'Matthew 14:27'], ['I sought the Lord, and he heard me,', 'and delivered me from all my fears.', 'Psalm 34:4'], ['Come unto me ...', 'and I will give you rest.', 'Matthew 11:28']] },
  /* First a sigh out, then one breath every three bars */
  waymaker: { song: "Way Maker / Leeland", title: ["Mind racing?", "Breathe with me"], sub: "Start with a big sigh out", intro: 3.38, fill: true, length: 59.9, dim: false, words: ['Breathe in', 'A bit more', 'Long sigh out'],
    plan: onBeats(72.01, 0.052, [[null, null, 4, 8], [8, 11.5, 13, 20], [20, 23.5, 25, 32], [32, 35.5, 37, 44], [44, 47.5, 49, 56], [56, 59.5, 61, 69.5]]),
    lines: ["", "He is here", "You are not alone", "Drop your shoulders", "He is still working", "Stay for another round"] },
  jireh: { song: "Jireh / Elevation Worship & Maverick City", title: ["Worried?", "Breathe with me"], sub: "Start with a big sigh out", intro: 4.02, fill: true, length: 59.9, dim: false, words: ['Breathe in', 'A bit more', 'Long sigh out'],
    plan: onBeats(70.01, 0.589, [[null, null, 4, 8], [8, 11.5, 13, 20], [20, 23.5, 25, 32], [32, 35.5, 37, 44], [44, 47.5, 49, 56], [56, 59.5, 61, 68.5]]),
    lines: ["", ["The Lord is my shepherd;", "I shall not want.", "Psalm 23:1"], ["My grace is", "sufficient for thee.", "2 Corinthians 12:9"], ["I will never leave thee,", "nor forsake thee.", "Hebrews 13:5"], ["Take therefore no thought", "for the morrow.", "Matthew 6:34"], ["My God shall supply", "all your need.", "Philippians 4:19"]] },
  reasons: { song: "10,000 Reasons / Matt Redman", title: ["Heavy heart?", "Breathe with me"], sub: "Start with a big sigh out", intro: 3.71, fill: true, length: 59.9, dim: false, words: ['Breathe in', 'A bit more', 'Long sigh out'],
    plan: onBeats(72.52, 0.396, [[null, null, 4, 8], [8, 11.5, 13, 20], [20, 23.5, 25, 32], [32, 35.5, 37, 44], [44, 47.5, 49, 56], [56, 59.5, 61, 69.5]]),
    lines: ["", ["Bless the Lord,", "O my soul.", "Psalm 103:1"], ["He restoreth", "my soul.", "Psalm 23:3"], ["Truly my soul", "waiteth upon God.", "Psalm 62:1"], ["Thy comforts", "delight my soul.", "Psalm 94:19"], ["Hope thou", "in God.", "Psalm 42:11"]] },
  beautiful: { song: "What A Beautiful Name / Hillsong Worship", title: ["Feeling anxious?", "Say His name"], sub: "Start with a big sigh out", intro: 3.91, fill: true, length: 59.9, dim: false, words: ['Breathe in', 'A bit more', 'Long sigh out'],
    plan: onBeats(68.01, 0.386, [[null, null, 4, 8], [8, 11.5, 13, 20], [20, 23.5, 25, 32], [32, 35.5, 37, 44], [44, 47.5, 49, 56], [56, 59.5, 61, 67.2]]),
    lines: ["", "Say His name slowly", "Let your shoulders drop", "Nothing is too heavy for Him", "Unclench your hands", "Stay for another round"] },
  need: { song: 'Lord, I Need You / Matt Maher', title: ['Running on empty?', 'Breathe with me'], sub: 'Start with a big sigh out', intro: 3.58, fill: true, length: 59.9, dim: false, words: ['Breathe in', 'A bit more', 'Long sigh out'],
    plan: onBeats(75.01, 0.383, [[null, null, 4, 8], [8, 11.5, 13, 20], [20, 23.5, 25, 32], [32, 35.5, 37, 44], [44, 47.5, 49, 56], [56, 59.5, 61, 70]]),
    lines: ['', 'Tell Him you need Him', 'You can stop holding it all', 'Drop your shoulders', 'Let Him carry this one', 'Stay for another round'] },
  gratitude: { song: "Gratitude / Brandon Lake", title: ["Can't calm down?", "Start with thanks"], sub: "And a big sigh out", intro: 3.28, fill: true, length: 59.9, dim: false, words: ['Breathe in', 'A bit more', 'Long sigh out'],
    plan: onBeats(78.01, 0.208, [[null, null, 4, 8], [8, 11.5, 13, 20], [20, 23.5, 25, 32], [32, 35.5, 37, 44], [44, 47.5, 49, 56], [56, 59.5, 61, 67.5], [67.5, 71.0, 72.5, 77.2]]),
    lines: ["", "Think of one good thing", "Thank Him for it", "Drop your shoulders", "Find another good thing", "Let the worry go", "One more round"] },
  grace: { song: "Amazing Grace / Chris Tomlin", title: ["Rough day?", "Breathe with me"], sub: "Start with a big sigh out", intro: 4.58, fill: true, length: 59.9, dim: false, words: ['Breathe in', 'A bit more', 'Long sigh out'],
    plan: onBeats(63.03, 0.773, [[null, null, 4, 8], [8, 11.5, 13, 18], [18, 21.5, 23, 28], [28, 31.5, 33, 38], [38, 41.5, 43, 48], [48, 51.5, 53, 58]]),
    lines: ["", ["Be not afraid, neither", "be thou dismayed.", "Joshua 1:9"], ["God is our refuge", "and strength.", "Psalm 46:1"], ["I will trust,", "and not be afraid.", "Isaiah 12:2"], ["Trust in the Lord", "with all thine heart.", "Proverbs 3:5"], ["The Lord is nigh unto them", "that are of a broken heart.", "Psalm 34:18"]] },
  /* Gymnopedie No. 1: the pianist's time is free, so each change is the measured time of a bass note or chord. Four bars per breath */
  piano: { song: 'Gymnopédie No. 1 / Satie', title: ['Breathe yourself', 'to sleep'], sub: 'In slowly, out even slower', intro: 5.2, length: 59.9, dim: true, bye: 'Goodnight',
    words: ['Breathe in', '', 'Breathe out'],
    plan: [[5.2, null, 8.6, 14.79], [14.79, null, 17.95, 24.55], [24.55, null, 27.74, 34.04], [34.04, null, 37.18, 44.05], [44.05, null, 47.44, 54.22]],
    lines: ['Get comfy and close your eyes', 'Drop your shoulders', 'Unclench your jaw', 'Let the bed hold you', 'Nothing left to do today'] },
  /* Famous piano. As with the Satie, the players' time is free, so every change is the measured time of a chord or bass note */
  nuvole: { song: 'Nuvole Bianche / Ludovico Einaudi', title: ['Anxious?', 'Take 30 seconds'], sub: 'Start with a big sigh out', intro: 3.84, fill: true, length: 29.9, dim: false, words: ['Breathe in', '', 'Long sigh out'],
    plan: [[null, null, 3.84, 9.88], [9.88, null, 12.83, 18.74], [18.74, null, 21.7, 27.65]],
    lines: ['', 'Drop your shoulders', 'One more, slower'] },
  river: { song: 'River Flows in You / Yiruma', title: ["Can't switch off?", 'Breathe with me'], sub: 'Start with a big sigh out', intro: 5.96, fill: true, length: 56, dim: false, words: ['Breathe in', '', 'Long sigh out'],
    plan: [[null, null, 5.96, 11.97], [11.97, null, 16.14, 22.77], [22.77, null, 26.33, 32.14], [32.14, null, 35.36, 41.89], [41.89, null, 45.1, 51.57]],
    lines: ['', 'Drop your shoulders', 'Unclench your jaw', 'Nothing to fix right now', 'Stay for another round'] },
  clair: { song: 'Clair de Lune / Debussy', title: ["Can't sleep?", 'Follow the moon'], sub: 'Start with a slow breath out', intro: 3.95, fill: true, length: 59.9, dim: true, bye: 'Goodnight', words: ['Breathe in', '', 'Breathe out'],
    plan: [[null, null, 3.95, 8.3], [8.3, null, 11.85, 16.87], [16.87, null, 20.6, 25.57], [25.57, null, 28.99, 33.45], [33.45, null, 36.35, 42.48], [42.48, null, 46, 52.71]],
    lines: ['', 'Get comfy and close your eyes', 'Drop your shoulders', 'Unclench your jaw', 'Let the bed hold you', 'Nothing left to do today'] },
  itiswell: { song: 'It Is Well / Bethel Music & Kristene DiMarco', title: ["Can't sleep?", 'Give Him the day'], sub: 'Start with a slow breath out', intro: 3.79, fill: true, length: 59.9, dim: true, bye: 'Goodnight', words: ['Breathe in', '', 'Breathe out'],
    plan: onBeats(64.97, .1, [[null, null, 4, 11], [11, null, 15, 22], [22, null, 26, 33], [33, null, 37, 44], [44, null, 48, 55]]),
    lines: ['', ['I will both lay me down', 'in peace, and sleep.', 'Psalm 4:8'], ['He giveth', 'his beloved sleep.', 'Psalm 127:2'], ['Thy sleep', 'shall be sweet.', 'Proverbs 3:24'], ['I awaked; for', 'the Lord sustained me.', 'Psalm 3:5']] },
};
const cycleOf = B => B.steps.reduce((a, s) => a + s[1], 0), lengthOf = B => B.length || B.intro + B.cycles * cycleOf(B);
/* every part of every breath: when, how long, and how full the lungs are before and after (0 to 1) */
function notesOf(B) {
  const n = [], add = (t, end, k, word, c, a, b) => n.push({ t, len: end - t, k, word, c, a, b });
  if (B.plan) { B.plan.forEach(([i, sip, o, end], c) => { if (i !== null) add(i, sip ?? o, 'in', B.words[0], c, 0, sip ? .78 : 1); if (sip) add(sip, o, 'in', B.words[1], c, .78, 1); add(o, end, 'out', B.words[2], c, 1, 0); }); return n; }
  let t = B.intro; const ins = B.steps.filter(s => s[0] === 'in').length;
  for (let c = 0; c < B.cycles; c++) for (const [k, len, word] of B.steps) { add(t, t + len, k, word, c, k !== 'in' ? 1 : len > 2 ? 0 : .78, k === 'out' ? 0 : k === 'in' && ins > 1 && len > 2 ? .78 : 1); t += len; }
  return n;
}
const sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
function lungs(B, N, t) { const n = N.find(n => t >= n.t && t < n.t + n.len); if (!n) return B.fill && t < N[0].t ? sm(t / N[0].t) : 0; return n.a + (n.b - n.a) * sm((t - n.t) / n.len); }

function makeBreather(cv, key) {
  const g = cv.getContext('2d'), B = BREATHS[key], D = lengthOf(B), N = notesOf(B), three = N.some(n => n.k === 'hold');
  const CX = 478, HZ = 725, HIT = 1085, R = n => { const s = Math.sin(n * 127.1 + 3.3) * 43758.5; return s - Math.floor(s); };
  const pal = B.dim ? { sky: ['#04061a', '#1c1f55'], sea: ['#161a48', '#04050f'], moon: '#ffe9c4', in: '#a9a4ff', hold: '#ffd9a0', out: '#6fc3d8' } : { sky: ['#0a1838', '#3f4a8c'], sea: ['#27396f', '#070d22'], moon: '#ffe3cf', in: '#ffb8a0', hold: '#ffd9a0', out: '#8fdcd0' };
  const X = { in: three ? -232 : -170, hold: 0, out: three ? 232 : 170 }, W = three ? 88 : 116;
  const P = s => 1 / (1 + .3 * s), gy = p => HZ + (HIT - HZ) * p, loop = k => Math.PI * 2 * k / D; // loop(k): k whole waves per video
  const glow = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.save(); g.globalAlpha *= a; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); };
  const text = (s, x, y, size, a = 1, col = '#fdf6ff') => { if (a <= 0) return; g.save(); g.globalAlpha *= a; g.font = `italic 800 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,8,34,.55)'; g.lineWidth = size * .13; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.restore(); };
  function lobe(sz) { g.beginPath(); g.moveTo(-22, -92); g.bezierCurveTo(-70, -150, -132, -60, -146, 30); g.bezierCurveTo(-158, 112, -120, 128, -76, 104); g.bezierCurveTo(-40, 86, -20, 70, -20, 20); g.closePath(); }
  function pair(t, v) {
    const s = .74 + .3 * v; g.save(); g.translate(CX, 1322); glow(0, 0, 210 + 130 * v, pal.moon, .16 + .24 * v);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, c] of [[30, '#fbd3dc'], [16, '#e79db4']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, -128 * s); g.lineTo(0, -62 * s); g.moveTo(-38 * s, -34 * s); g.quadraticCurveTo(-6, -46 * s, 0, -64 * s); g.quadraticCurveTo(6, -46 * s, 38 * s, -34 * s); g.stroke(); }
    for (const e of [1, -1]) { g.save(); g.scale(e * s, s); g.translate(-8, 0); lobe(); const q = g.createLinearGradient(-130, -110, -30, 120); q.addColorStop(0, '#ffc6d3'); q.addColorStop(1, '#d9739a'); g.fillStyle = q; g.fill(); g.strokeStyle = '#ffe6ec'; g.lineWidth = 5; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-104, -38, 9, 24, .42, 0, 7); g.fill();
      g.strokeStyle = '#5b2346'; g.lineWidth = 6; for (const x of [-108, -62]) { g.beginPath(); g.arc(x, 20, 11, .25, Math.PI - .25); g.stroke(); }
      g.fillStyle = 'rgba(255,120,140,.6)'; for (const x of [-124, -46]) { g.beginPath(); g.ellipse(x, 44, 10, 6, 0, 0, 7); g.fill(); }
      g.lineWidth = 5; g.beginPath(); g.arc(-85, 46, 9, .3, Math.PI - .3); g.stroke(); g.restore(); }
    g.restore();
  }
  function draw(t) {
    const v = lungs(B, N, t), cur = N.find(n => t >= n.t && t < n.t + n.len);
    let q = g.createLinearGradient(0, 0, 0, HZ); q.addColorStop(0, pal.sky[0]); q.addColorStop(1, pal.sky[1]); g.fillStyle = q; g.fillRect(0, 0, 1080, HZ);
    for (let i = 0; i < 110; i++) { g.globalAlpha = .25 + .3 * R(i) + .2 * Math.sin(loop(3 + (i % 5)) * t + i); g.fillStyle = '#fff'; g.beginPath(); g.arc(R(i + 200) * 1080, R(i + 400) * (HZ - 30), 1.4 + 2 * R(i + 600), 0, 7); g.fill(); } g.globalAlpha = 1;
    const mr = 176 + 14 * v; glow(CX, HZ - 150, 420 + 110 * v, pal.moon, .3 + .22 * v); g.fillStyle = pal.moon; g.globalAlpha = .5 + .12 * v; g.beginPath(); g.arc(CX, HZ - 150, mr, 0, 7); g.fill(); g.globalAlpha = .1; g.fillStyle = '#7a5f88'; for (const [x, y, r] of [[-70, -40, 34], [50, 30, 46], [30, -90, 22], [-40, 70, 26]]) { g.beginPath(); g.arc(CX + x, HZ - 150 + y, r, 0, 7); g.fill(); } g.globalAlpha = 1;
    for (const [h, c, k, o] of [[74, B.dim ? '#141748' : '#33407c', 2.1, 0], [42, B.dim ? '#0d1036' : '#263468', 3.3, 2]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, HZ + 2); for (let x = 0; x <= 1080; x += 20) g.lineTo(x, HZ - h * (.45 + .3 * Math.sin(x / 1080 * k * 6 + o) + .25 * Math.sin(x / 1080 * k * 11 + o * 2))); g.lineTo(1080, HZ + 2); g.fill(); }
    q = g.createLinearGradient(0, HZ, 0, 1700); q.addColorStop(0, pal.sea[0]); q.addColorStop(1, pal.sea[1]); g.fillStyle = q; g.fillRect(0, HZ, 1080, 1920 - HZ);
    for (let i = 0; i < 90; i++) { const d = (i + .5) / 90, y = HZ + 6 + d * d * 900, w = (20 + 90 * R(i)) * (.4 + 2 * d), x = CX + (R(i + 50) - .5) * (240 + 1500 * d) + 16 * Math.sin(loop(4 + (i % 4)) * t + i); g.globalAlpha = (.05 + .1 * R(i + 9)) * (1 + .5 * Math.sin(loop(5 + (i % 3)) * t + i * 2)); g.fillStyle = pal.moon; g.beginPath(); g.ellipse(x, y, w, 2 + 4 * d, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    // the path
    const half = three ? 372 : 330, far = P(60), near = 2.6; q = g.createLinearGradient(0, HZ, 0, 1650); q.addColorStop(0, 'rgba(6,8,30,.15)'); q.addColorStop(.3, 'rgba(6,8,30,.6)'); q.addColorStop(1, 'rgba(4,5,16,.85)'); g.fillStyle = q; g.beginPath(); g.moveTo(CX - half * far, gy(far)); g.lineTo(CX + half * far, gy(far)); g.lineTo(CX + half * near, gy(near)); g.lineTo(CX - half * near, gy(near)); g.fill();
    for (const e of [-1, 1]) { g.beginPath(); g.moveTo(CX + e * half * far, gy(far)); g.lineTo(CX + e * half * near, gy(near)); g.strokeStyle = pal.moon; for (const [w, a] of [[26, .05], [10, .1], [3, .5]]) { g.lineWidth = w; g.globalAlpha = a; g.stroke(); } } g.globalAlpha = 1;
    // resting spots
    const words = { in: 'In', hold: 'Hold', out: 'Out' };
    for (const k of three ? ['in', 'hold', 'out'] : ['in', 'out']) { const x = CX + X[k], on = cur && cur.k === k ? Math.min(sm((t - cur.t) / .5), sm((cur.t + cur.len - t) / .5)) : 0; glow(x, HIT, 190, pal[k], .5 * on); g.beginPath(); g.roundRect(x - W, HIT - 56, W * 2, 112, 56); g.fillStyle = 'rgba(8,10,34,.75)'; g.fill(); g.globalAlpha = .75 * on; g.fillStyle = pal[k]; g.fill(); g.globalAlpha = 1; g.strokeStyle = pal[k]; g.lineWidth = 5; g.stroke(); }
    // ribbons of breath, drawn far to near; each one shrinks into its spot as you breathe. Next round's show after the last, so it loops
    const all = B.dim ? N : [...N, ...N.map(n => ({ ...n, t: n.t + D }))];
    for (let i = all.length - 1; i >= 0; i--) { const n = all[i], z0 = Math.max(0, n.t - t), z1 = Math.min(26, n.t + n.len - t); if (z1 <= z0 || z0 > 26) continue; const a = P(z0), c = P(z1), x0 = CX + X[n.k] * a, x1 = CX + X[n.k] * c, w0 = W * .62 * a, w1 = W * .62 * c;
      q = g.createLinearGradient(0, gy(a), 0, gy(c)); q.addColorStop(0, pal[n.k]); q.addColorStop(1, pal[n.k] + '66'); g.globalAlpha = .82 * sm((26 - z0) / 8); g.fillStyle = q; g.beginPath(); g.moveTo(x0 - w0, gy(a)); g.quadraticCurveTo(x0, gy(a) + 30 * a, x0 + w0, gy(a)); g.lineTo(x1 + w1, gy(c)); g.quadraticCurveTo(x1, gy(c) - 18 * c, x1 - w1, gy(c)); g.fill(); g.globalAlpha = 1; }
    for (const k of three ? ['in', 'hold', 'out'] : ['in', 'out']) text(words[k], CX + X[k], HIT + 2, 58);
    // air going in and out
    if (cur && cur.k !== 'hold') for (let i = 0; i < 22; i++) { let f = ((t - cur.t) * .42 + R(i)) % 1; const edge = Math.min(1, (t - cur.t) / .6, (cur.t + cur.len - t) / .8); if (cur.k === 'in') f = 1 - f; const x = CX + (R(i + 30) - .5) * 320 * f, y = 1212 - 70 * f - 40 * f * R(i + 60); g.globalAlpha = Math.max(0, edge) * .7 * Math.sin(Math.PI * f); g.fillStyle = pal[cur.k]; g.beginPath(); g.arc(x, y, 4 + 5 * R(i + 90), 0, 7); g.fill(); } g.globalAlpha = 1;
    pair(t, v);
    // words
    const ta = Math.max(sm((B.intro + .3 - t) / .7), B.dim ? 0 : sm((t - D + .6) / .6)); text(B.title[0], CX, 372, 124, ta); text(B.title[1], CX, 492, 124, ta, pal.moon); text(B.sub, CX, 606, 58, ta);
    if (cur) { const e = t - cur.t, a = Math.min(sm(e / .35), sm((cur.len - e - (!B.dim && cur.t + cur.len > D - .2 ? .7 : 0)) / .3)); text(cur.word, CX, B.count ? 470 : Array.isArray(B.lines[cur.c]) ? 530 : 500, 138, a); if (B.count) { const f = e % 1; text(String(Math.ceil(cur.len - e - 1e-6)), CX, 604, 112, Math.min(sm(f / .2), sm((1 - f) / .2)), pal[cur.k]); }
      const own = N.filter(n => n.c === cur.c), z = own[own.length - 1], l = t - own[0].t, left = z.t + z.len - t, a2 = Math.min(sm((l - .3) / .8), sm((left - .2) / .8)) * (z.t + z.len > D - .2 && !B.dim ? sm((D - t - .7) / .5) : 1), L = B.lines[cur.c];
      if (Array.isArray(L)) { text(L[0], CX, 292, 56, a2, pal.moon); text(L[1], CX, 354, 56, a2, pal.moon); text(L[2], CX, 412, 40, a2); } else text(L, CX, 330, 56, a2, pal.moon); }
    if (B.bye) { const e = N[N.length - 1], l = t - e.t - e.len; text(B.bye, CX, 500, 124, Math.min(sm(l / 1), sm((D - t - .6) / 1.6)), pal.moon); }
    if (B.song) text(B.song, CX, 1500, 38, .75);
    // sleep: get darker with every breath, and finish almost black
    if (B.dim) { const k = .1 + .5 * sm(t / D), a = Math.max(k, 1 - sm(t / .8 + .55), .97 * sm((t - D + 4) / 4)); g.fillStyle = `rgba(1,1,6,${a})`; g.fillRect(0, 0, 1080, 1920); }
  }
  cv.width = 1080; cv.height = 1920; return { draw, D };
}

/* Original ambient sound. The breath is audible: a tone and soft air rise as you breathe in, settle as you hold, and fall as you breathe out. */
async function renderBreath(key, sr = 44100) {
  const B = BREATHS[key], D = lengthOf(B), N = notesOf(B), C = new OfflineAudioContext(2, Math.round(2 * D * sr), sr);
  const out = C.createGain(); out.gain.value = B.dim ? 1.2 : 1.4; out.connect(C.destination);
  const ib = C.createBuffer(2, sr * 4, sr), nb = C.createBuffer(1, sr * 6, sr); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
  for (let c = 0; c < 2; c++) { const d = ib.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = rnd() * Math.pow(1 - i / d.length, 2.6); } { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd(); }
  const rev = C.createConvolver(); rev.buffer = ib; const wet = C.createGain(); wet.gain.value = .5; rev.connect(wet).connect(out);
  const hz = m => 440 * 2 ** ((m - 69) / 12), chords = [[38, 50, 57, 61, 66], [43, 50, 59, 62, 66], [35, 50, 54, 62, 69], [45, 52, 57, 61, 64], [43, 50, 57, 59, 66]], cyc = cycleOf(B);
  function tone(type, f0, f1, t, d, v, a, r, cut) { const o = C.createOscillator(), e = C.createGain(), f = C.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); f.type = 'lowpass'; f.frequency.value = cut; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + a); e.gain.setValueAtTime(v, t + Math.max(a, d - .01)); e.gain.linearRampToValueAtTime(0, t + d + r); o.connect(f).connect(e); e.connect(out); e.connect(rev); o.start(t); o.stop(t + d + r + .05); }
  for (const off of [0, D]) {
    chords[0].forEach(m => tone('triangle', hz(m), hz(m), off, B.intro, .03, 2, 3, 600));
    for (let c = 0; c < B.cycles; c++) chords[c % 5].forEach((m, i) => { for (const x of [.9985, 1.0015]) tone(i ? 'triangle' : 'sine', hz(m) * x, hz(m) * x, off + B.intro + c * cyc, cyc - 1, i ? .026 : .07, 3, 3.5, 700); });
    for (const n of N) { const t = off + n.t, last = n.k === 'in' && n.len < 2;
      if (n.k === 'in') { tone('sine', hz(last ? 69 : 62), hz(last ? 74 : 69), t, n.len, .11, n.len * .5, .5, 1500); tone('sine', hz(last ? 81 : 74), hz(last ? 81 : 74), t, .05, .06, .02, 1.6, 3000); }
      if (n.k === 'hold') tone('sine', hz(69), hz(69), t, n.len, .035, .5, .6, 1200);
      if (n.k === 'out') { tone('sine', hz(B.steps.length > 2 && !B.count ? 74 : 69), hz(57), t, n.len, .11, .6, .8, 1500); tone('sine', hz(66), hz(66), t, .05, .06, .02, 2, 3000); }
      if (n.k !== 'hold') { const s = C.createBufferSource(), f = C.createBiquadFilter(), e = C.createGain(); s.buffer = nb; s.loop = true; f.type = 'bandpass'; f.Q.value = .7; const up = n.k === 'in'; f.frequency.setValueAtTime(up ? 350 : 1100, t); f.frequency.exponentialRampToValueAtTime(up ? 1300 : 260, t + n.len); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(up ? .11 : .13, t + n.len * (up ? .7 : .2)); e.gain.linearRampToValueAtTime(0, t + n.len); s.connect(f).connect(e).connect(out); s.start(t); s.stop(t + n.len + .05); } }
  }
  // keep the second pass: the tail of the first is already ringing under it, so the loop has no gap
  const full = await C.startRendering(), n = Math.round(D * sr), res = [0, 1].map(c => full.getChannelData(c).slice(n, 2 * n));
  // blend the last half second into what comes just before the start, so the join can't click
  if (!B.dim) { const m = Math.round(sr / 2); res.forEach((d, c) => { const src = full.getChannelData(c); for (let i = 0; i < m; i++) { const k = (i + 1) / m; d[n - m + i] = d[n - m + i] * (1 - k) + src[n - m + i] * k; } }); }
  if (B.dim) for (const d of res) for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / sr / 1.5) * Math.min(1, (n - i) / sr / 4);
  return res;
}
