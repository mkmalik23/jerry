"""Measured QA gate (workflow patch §1). Reads qa/cap/ (from qa_capture.js) and fails on any violation.

  pacing   1 fps contact sheet; stall = picture not advancing for 3+ s while words play
  (the puppet checks for head shape, rim light and foot-lock were deleted with the stickman look on 2026-12-20)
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
R = dict(stalls=[])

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
fails = [f"pacing stall {s['t0']:.1f}–{s['t1']:.1f}s ({s['shot']})" for s in R['stalls']]
summary = dict(stalls=len(R['stalls']), frames=len(cf), total_fails=len(fails))
json.dump(dict(summary=summary, fails=fails, **R), open(f'{P}/qa/qa_report.json', 'w'), indent=1)
L = ['# S001 measured QA report', '', '| Check | Target | Measured |', '|---|---|---|',
     f"| Pacing stalls (3+ s) | 0 | {summary['stalls']} ({len(cf)} frames at 1 fps) |", '',
     f'## Failures ({len(fails)})', ''] + [f'- {x}' for x in fails]
open(f'{P}/qa/qa_report.md', 'w').write('\n'.join(L) + '\n')
print(json.dumps(summary, indent=1))
sys.exit(1 if fails else 0)
