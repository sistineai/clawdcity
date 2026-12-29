"""Builds public/songs.js: the beats, words and squeeze charts for every song.
   python3 tools/build_charts.py <folder with <key>-9.json lyric timings> [--retrack]
   Holds sit on the "hold it" lines and on long instrumental gaps; quick squeezes fall on the beat."""
import sys, json, re, os, numpy as np
from concurrent.futures import ThreadPoolExecutor
import subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = sys.argv[1]
# key: title, bpm the drums were measured at, colour theme, mood line, banners for the two chorus blocks
SONGS = {
 'squeeze': ('Squeeze on the Beat', 120.2, 0, 'Disco', ['NO DANCING', 'JUST SQUEEZE']),
 'lift': ('Lift It Up', 105.5, 1, 'Funk', ['BUM LOOSE', 'BELLY LOOSE']),
 'pillow': ('Pillow Talk Workout', 92.3, 3, 'Late night', ['LIGHTS OUT', 'STAY COSY']),
 'redlight': ('Red Light Green Light', 100.3, 4, 'Hip hop', ['RED LIGHT', 'SQUEEZE']),
 'steel': ('Floor of Steel', 113.6, 5, 'Arena rock', ['LIFT IT', 'LIKE YOU MEAN IT']),
 'phone': ('Hold the Phone', 104.2, 2, 'Pop R&B', ['PLEASE HOLD', 'KEEP BREATHING']),
 'nobody': ('Nobody Knows', 126.0, 0, 'Dance pop', ['KEEP A', 'STRAIGHT FACE']),
 'elevator': ('Elevator', 124.0, 1, 'House', ['GOING UP', 'LIFT AND LET GO']),
 'table': ('Under the Table', 98.0, 4, 'Latin pop', ['UNDER', 'THE TABLE']),
 'fivelives': ('Five Lives', 129.2, 3, 'Arcade synth', ['PLAYER ONE', 'STAY LOOSE']),
 'sneeze': ("Don't Make Me Sneeze", 132.5, 2, 'New wave', ['SQUEEZE', 'THEN SNEEZE']),
 'trampoline': ('Trampoline', 156.0, 5, 'Pop punk', ['NO LEAKS', 'ON THIS NET']),
}
sr, h = 22050, 128
def feats(k):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ROOT}/songs/{k}.mp3', '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout
    y = np.pad(np.frombuffer(raw, 'f4'), 512); n = (len(y) - 1024) // h; w = np.hanning(1024).astype('f4')
    D = np.empty((513, n), 'f4')
    for i in range(0, n, 2000):
        ix = np.arange(i, min(n, i + 2000))[:, None] * h + np.arange(1024); D[:, i:i + len(ix)] = np.abs(np.fft.rfft(y[ix] * w)).T
    f = np.fft.rfftfreq(1024, 1 / sr); L = np.log1p(20 * D); d = np.zeros_like(L); d[:, 2:] = L[:, 2:] - L[:, :-2]
    N = lambda x: np.minimum(x / np.percentile(x, 98), 1.4); o = lambda a, b: N(np.maximum(0, d[(f >= a) & (f < b)]).sum(0))
    return o(30, 150), o(150, 1500), o(1500, 8000), (len(y) - 1024) / sr
def track(e, bpm, tight=250):
    best = None
    for s in np.arange(bpm - 1.5, bpm + 1.6, .5):
        P = 60 / s * sr / h; m = len(e); lo, hi = int(P * .75), int(P * 1.3); tau = np.arange(lo, hi + 1); pen = -tight * np.log(tau / P) ** 2; C = e.copy(); B = np.full(m, -1)
        for t in range(hi, m):
            c = C[t - tau] + pen; i = int(np.argmax(c)); C[t] += c[i]; B[t] = t - tau[i]
        q = int(P * 1.2); t = int(np.argmax(C[-q:]) + m - q)
        if best is None or C.max() > best[0]:
            b = []; u = t
            while u >= 0: b.append(u); u = B[u]
            best = (C.max(), np.array(b[::-1]) * h / sr)
    t = best[1]; d = np.diff(t); md = np.median(d); out = t.copy()
    for i in range(len(t)):                       # iron out the tracker's few-millisecond jitter, but not real tempo changes
        a, b = max(0, i - 3), min(len(t), i + 4); x = np.arange(a, b)
        if (abs(np.diff(t[a:b]) / md - 1) < .1).all(): out[i] = np.polyval(np.polyfit(x, t[a:b], 1), i)
    while out[0] > md: out = np.insert(out, 0, out[0] - md)
    return out, md
def chart(k, t, md, dur, L):
    beat = lambda s: int(np.argmin(abs(t - s))); P = md; n = len(t)
    last = next((i for i in range(n - 1, 0, -1) if t[i] < dur - 5.2)); end = last          # scorecard needs a few seconds
    lines = [(l['start_ms'] / 1000, l['end_ms'] / 1000, l['text']) for l in L if l['type'] == 'lyrics' and l['start_ms']]
    lines.sort(); spans = []
    def hold(a, b, big):                           # beats a..b, kept to a safe length
        ln = min(b - a, int(round(big / P))); ln = max(int(round(2.6 / P)), ln); return (a, ln)
    H = [x for x in lines if re.match(r"(hold|power up|slow, slow|long light|let it melt)", x[2], re.I) and not re.match(r'Hold[,!] (hold, hold the|The)', x[2])]
    for i, (a, b, w) in enumerate(H): spans.append(hold(beat(a), beat(b) + 1, 5.6))
    ev = [x[0] for x in lines] + [dur]
    prev = 0
    for a, b, w in lines + [(dur, dur, '')]:      # instrumental gaps
        if a - prev > 6.4: spans.append(hold(beat(prev) + 2, beat(a) - 2, 5.6))
        prev = b
    spans.sort(); holds = []
    for a, ln in spans:
        if a < 6: a = 6
        if holds and a < holds[-1][0] + holds[-1][1] + 2: continue
        if a + ln > end - 2: continue
        holds.append((a, ln))
    # long stretches with no hold at all get one at the end of a line
    pts = [0] + [a for a, _ in holds] + [end]
    for x, y in zip(pts, pts[1:]):
        if (y - x) * P > 21: 
            m = (x + y) // 2; m = beat(min((l[0] for l in lines), key=lambda s: abs(s - t[m]))); c = (m, int(round(3.6 / P)))
            if all(c[0] + c[1] + 2 <= a or c[0] >= a + l + 2 for a, l in holds) and c[0] > 8: holds.append(c)
    holds.sort()
    free = lambda b: all(b + 1 < a or b >= a + l + 2 for a, l in holds) and 4 <= b <= end - 2
    def flicks(gap, triples, lvl=1):                     # gap in seconds between quick ones
        st = max(1, int(np.ceil(gap / P - .15))); st += st % 2 if st > 1 else 0; out = []; b = 4; phrase = 0
        while b < end - 1:
            grp = []
            fast = triples and P >= .44 and phrase % 2 == 1
            if fast:
                for q in range(0, 12 if lvl == 2 else 8, 4): grp += [b + q, b + q + 1, b + q + 2]
            else: grp = [b + q for q in range(0, (14 if lvl == 2 else 10) if st < 3 else 13, st)]
            out += [x for x in grp if free(x)]; b += 16; phrase += 1
        return out
    F = {'easy': flicks(1.7, False), 'normal': flicks(.8, True), 'hard': None}
    F['hard'] = flicks(.8, True, 2)
    lv = {}
    for d, cap in (('easy', 3.2), ('normal', 4.6), ('hard', 6.2)):
        hs = [[int(a), int(min(l, max(2, round(cap / P))))] for a, l in holds]; lv[d] = {'flicks': [int(x) for x in F[d]], 'holds': hs}
    rounds = [0] + [int(round(end * i / 6 / 4) * 4) for i in range(1, 6)]
    return lv, rounds, int(end), lines
def one(k):
    title, bpm, theme, mood, ban = SONGS[k]; lo, mi, hi, dur = feats(k); e = lo + .5 * mi + .7 * hi; e = np.convolve(e, [.25, .5, .25], 'same')
    t, md = track(e - e.mean(), bpm); J = json.load(open(f'{SRC}/{k}-9.json'))['result']['songs'][0]['lyrics_timing']['lines']
    lv, rounds, end, lines = chart(k, t, md, dur, J)
    b = lambda s: round(float(np.interp(s, t, np.arange(len(t)))), 2)
    s = {'title': title, 'mood': mood, 'bpm': bpm, 'theme': theme, 'secs': round(dur), 'end': end, 'rounds': rounds, 'levels': lv,
      'banners': [[4.3, 4.3 + round(3.4 / md), '5 LIVES', 'MISS = LOSE ONE'], [rounds[2] + .5, rounds[2] + .5 + round(3 / md), *ban], [rounds[4] + .5, rounds[4] + .5 + round(3 / md), 'LET GO', 'ALL THE WAY']],
      'words': [[b(x), b(y), w] for x, y, w in lines], 'beats': [round(float(x), 3) for x in t]}
    # loudest attack within 35 ms of each squeeze, against the same squeezes moved a quarter and a half beat off
    top = lambda x: np.array([e[max(0, int((v - .035) * sr / h)):int((v + .035) * sr / h) + 1].max() for v in x]); rep = []
    for d in ('easy', 'normal', 'hard'):
        q = np.array([t[a] for a in lv[d]['flicks'] + [a for a, _ in lv[d]['holds']]]); on = top(q); base = max(np.median(top(q + md / 4)), np.median(top(q - md / 4)))
        rep.append(f"{d} {len(q)}: {(on > base).mean():.0%} clear hits, on {np.median(on):.2f} vs {base:.2f}/{np.median(top(q + md / 2)):.2f}")
    irr = np.diff(t); return k, s, f"{k:11} {dur:.1f}s end {t[end]:.1f}s uneven {(abs(irr / md - 1) > .1).sum()} | " + ' | '.join(rep) + ' | holds ' + ' '.join(f"{t[a]:.0f}s+{t[min(a + l, len(t) - 1)] - t[a]:.1f}" for a, l in lv['hard']['holds'])
if __name__ == '__main__':
    out = {}
    from multiprocessing import Pool
    with Pool(4) as p:
        for k, s, r in p.imap(one, list(SONGS)): out[k] = s; print(r, flush=True)
    open(f'{ROOT}/public/songs.js', 'w').write('/* Made by tools/build_charts.py. Beats are in seconds; squeezes and words are in beats. */\nconst SONGS = {\n' + ',\n'.join(f'  {k}: {json.dumps(v, separators=(",", ":"))}' for k, v in out.items()) + '\n};\nif (typeof module !== "undefined") module.exports = SONGS;\n')
