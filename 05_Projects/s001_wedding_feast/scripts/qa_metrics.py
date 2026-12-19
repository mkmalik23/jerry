"""Measured QA gate (workflow patch §1). Reads qa/cap/ (from qa_capture.js) and fails on any violation.

  1 head aspect   W/H of each head oval            1.02 – 1.12
  2 rim light     edge band (1–3 px out) / surround (8–12 px out) >= 1.20 (hard fail < 1.15); glow bleed <= 4 px
  3 foot-lock     planted feet + mid-layer props vs the floor layer: drift < 1 px
  4 pacing        1 fps contact sheet; stall = picture not advancing for 3+ s while words play
usage: python scripts/qa_metrics.py   -> qa/qa_report.md, qa/qa_report.json, qa_frames/contact_sheet_1fps.png
"""
import json, os, sys
import cv2, numpy as np

P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CAP = f'{P}/qa/cap'
D = json.load(open(f'{P}/data/shots.json'))
WORDS = json.load(open(f'{P}/data/words.json'))
shot_of = lambda t: next((s['id'] for s in D['shots'] if s['t0'] <= t < s['t1']), D['shots'][-1]['id'])
idx = lambda d: json.load(open(f'{CAP}/{d}.json'))
img = lambda f: cv2.imread(f'{CAP}/{f}', cv2.IMREAD_COLOR)
LUM = lambda im: (.0722 * im[..., 0] + .7152 * im[..., 1] + .2126 * im[..., 2]).astype(np.float32)   # BGR -> Rec.709 luma
R = dict(heads=[], rim=[], feet=[], stalls=[])

# 1 ---- head aspect
for fr in idx('heads')['frames']:
    im = img(fr['f']); m = ((im[..., 2] > 128) & (im[..., 0] > 128) & (im[..., 1] < 100)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    for k in range(1, n):
        x, y, w, h, a = st[k]
        if a < 300 or x == 0 or y == 0 or x + w >= m.shape[1] or y + h >= m.shape[0] or not .72 < a / (w * h) < .84:
            continue   # cropped by the frame or overlapped by another head: not measurable
        R['heads'].append(dict(t=fr['t'], shot=shot_of(fr['t']), aspect=round(w / h, 4), w=int(w), h=int(h)))

# 2 ---- rim contrast + glow bleed
for fr in idx('comp')['frames']:
    f = fr['f'].split('/')[1]
    if not os.path.exists(f'{CAP}/mask/{f}'):
        continue
    mk = cv2.cvtColor(img('mask/' + f), cv2.COLOR_BGR2GRAY) > 8
    if mk.sum() < 500:
        continue
    dist = cv2.distanceTransform((~mk).astype(np.uint8), cv2.DIST_L2, 5)
    act, comp = LUM(img('actors/' + f)), LUM(img('comp/' + f))
    glow = (act > 6) & ~mk & (dist < 40)
    bleed = float(np.percentile(dist[glow], 99.5)) if glow.sum() > 20 else 0.
    inner, outer = (dist >= 1) & (dist <= 3), (dist >= 8) & (dist <= 12)
    ratio = float(comp[inner].mean() / max(comp[outer].mean(), 1e-3))
    R['rim'].append(dict(t=fr['t'], shot=shot_of(fr['t']), ratio=round(ratio, 3), bleed_px=round(bleed, 2),
                         edge=round(float(comp[inner].mean()), 1), surround=round(float(comp[outer].mean()), 1)))

# 3 ---- foot-lock / prop pinning
mk_ = idx('markers'); planted = {(round(l['t'], 3), l['code']): l['planted'] for l in mk_['log']}


def centroid(ch, v):
    m = (np.abs(ch.astype(int) - v) <= 2).astype(np.uint8)
    n, lab, st, c = cv2.connectedComponentsWithStats(m)
    if n < 2:
        return None
    k = 1 + int(np.argmax(st[1:, 4]))
    return c[k] if st[k, 4] >= 12 else None


for fr in mk_['frames']:
    im = img(fr['f']); B, G, Rr = im[..., 0], im[..., 1], im[..., 2]
    for (t, code), ok in planted.items():
        if t != round(fr['t'], 3) or not ok:
            continue
        v = 250 - 20 * code
        a, b = centroid(B, v), centroid(Rr if code == 8 else G, v)
        if a is None or b is None:
            continue   # dot outside the frame
        R['feet'].append(dict(t=fr['t'], shot=shot_of(fr['t']), code=code, what='mid-layer prop' if code == 8 else f'actor{code // 2} foot{code % 2}',
                              drift_px=round(float(np.hypot(*(a - b))), 2)))

# 4 ---- 1 fps contact sheet + pacing stalls
cf = idx('comp')['frames']; small = []
for fr in cf:
    g = cv2.cvtColor(cv2.resize(img(fr['f']), (270, 480), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.float32)
    g[310:372] = 0   # caption band (captions change with the words, they are not picture motion)
    small.append(g)
diffs = [0.] + [float(np.abs(a - b).mean()) for a, b in zip(small, small[1:])]
speaking = lambda t: any(w['s'] < t + .5 and w['e'] > t - .5 for w in WORDS)
STILL = 1.6   # mean abs change per second (0-255) below which the picture is treated as not advancing
run = []
for fr, d in zip(cf, diffs):
    if d < STILL and speaking(fr['t']):
        run.append(fr['t'])
    else:
        if len(run) >= 3: R['stalls'].append(dict(t0=run[0] - .5, t1=run[-1] + .5, shot=shot_of(run[0])))
        run = []
if len(run) >= 3: R['stalls'].append(dict(t0=run[0] - .5, t1=run[-1] + .5, shot=shot_of(run[0])))
stalled = {round(t, 3) for s in R['stalls'] for t in [f['t'] for f in cf] if s['t0'] <= t <= s['t1']}
tiles = []
for fr, d in zip(cf, diffs):
    th = cv2.resize(img(fr['f']), (180, 320), interpolation=cv2.INTER_AREA)
    cv2.rectangle(th, (0, 0), (179, 319), (40, 40, 230) if round(fr['t'], 3) in stalled else (60, 60, 60), 4 if round(fr['t'], 3) in stalled else 1)
    cv2.putText(th, f"{fr['t']:.1f}s {shot_of(fr['t'])} d{d:.1f}", (6, 312), cv2.FONT_HERSHEY_SIMPLEX, .42, (255, 255, 255), 1, cv2.LINE_AA)
    tiles.append(th)
cols = 12
while len(tiles) % cols: tiles.append(np.zeros_like(tiles[0]))
sheet = np.vstack([np.hstack(tiles[i:i + cols]) for i in range(0, len(tiles), cols)])
os.makedirs(f'{P}/qa_frames', exist_ok=True); cv2.imwrite(f'{P}/qa_frames/contact_sheet_1fps.png', sheet)
R['motion_per_second'] = [dict(t=f['t'], d=round(d, 2)) for f, d in zip(cf, diffs)]

# ---- verdict
fails = []
for h in R['heads']:
    if not 1.02 <= h['aspect'] <= 1.12: fails.append(f"head aspect {h['aspect']} at {h['t']}s ({h['shot']})")
for r in R['rim']:
    if r['ratio'] < 1.20: fails.append(f"rim {r['ratio']}x at {r['t']}s ({r['shot']})" + (' HARD' if r['ratio'] < 1.15 else ''))
    if r['bleed_px'] > 4: fails.append(f"glow bleed {r['bleed_px']} px at {r['t']}s ({r['shot']})")
for f in R['feet']:
    if f['drift_px'] >= 1: fails.append(f"{f['what']} drift {f['drift_px']} px at {f['t']}s ({f['shot']})")
for s in R['stalls']:
    fails.append(f"pacing stall {s['t0']:.1f}–{s['t1']:.1f}s ({s['shot']})")


def stat(rows, k, f):
    return f(r[k] for r in rows) if rows else None


by = lambda rows, k, f: {s['id']: stat([r for r in rows if r['shot'] == s['id']], k, f) for s in D['shots']}
summary = dict(
    heads=dict(n=len(R['heads']), min=stat(R['heads'], 'aspect', min), max=stat(R['heads'], 'aspect', max), fails=sum(not 1.02 <= h['aspect'] <= 1.12 for h in R['heads'])),
    rim=dict(n=len(R['rim']), min_ratio=stat(R['rim'], 'ratio', min), max_bleed=stat(R['rim'], 'bleed_px', max),
             fails=sum(r['ratio'] < 1.2 or r['bleed_px'] > 4 for r in R['rim'])),
    feet=dict(n=len(R['feet']), max_drift=stat(R['feet'], 'drift_px', max), fails=sum(f['drift_px'] >= 1 for f in R['feet'])),
    stalls=len(R['stalls']), total_fails=len(fails))
json.dump(dict(summary=summary, fails=fails, **R), open(f'{P}/qa/qa_report.json', 'w'), indent=1)
L = ['# S001 measured QA report', '', '| Check | Target | Measured | Fails |', '|---|---|---|---|',
     f"| Head aspect | 1.02–1.12 | {summary['heads']['min']}–{summary['heads']['max']} ({summary['heads']['n']} heads) | {summary['heads']['fails']} |",
     f"| Rim edge/surround | ≥ 1.20× | min {summary['rim']['min_ratio']}× ({summary['rim']['n']} frames) | {sum(r['ratio'] < 1.2 for r in R['rim'])} |",
     f"| Glow bleed | ≤ 4 px | max {summary['rim']['max_bleed']} px | {sum(r['bleed_px'] > 4 for r in R['rim'])} |",
     f"| Foot/prop drift | < 1 px | max {summary['feet']['max_drift']} px ({summary['feet']['n']} samples) | {summary['feet']['fails']} |",
     f"| Pacing stalls (3+ s) | 0 | {summary['stalls']} | {summary['stalls']} |", '',
     '## Per shot', '', '| Shot | Head aspect | Rim min | Bleed max | Drift max |', '|---|---|---|---|---|']
ha, hb = by(R['heads'], 'aspect', min), by(R['heads'], 'aspect', max)
rm, bl, dr = by(R['rim'], 'ratio', min), by(R['rim'], 'bleed_px', max), by(R['feet'], 'drift_px', max)
for s in D['shots']:
    i = s['id']; L.append(f"| {i} | {ha[i]}–{hb[i]} | {rm[i]} | {bl[i]} | {dr[i]} |" if ha[i] else f"| {i} | – | {rm[i]} | {bl[i]} | {dr[i]} |")
L += ['', f'## Failures ({len(fails)})', ''] + [f'- {x}' for x in fails[:80]] + (['- …'] if len(fails) > 80 else [])
open(f'{P}/qa/qa_report.md', 'w').write('\n'.join(L) + '\n')
print(json.dumps(summary, indent=1))
sys.exit(1 if fails else 0)
