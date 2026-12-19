"""Shot list + captions for S001 -> data/shots.json (read by both the HyperFrames and the Remotion edit).

Camera keys follow depthshot.js: vx, vy (view centre, plate uv), lz (ln zoom), roll (deg), px, py (truck/pedestal
parallax per depth unit), pz (dolly magnification per depth unit). Each shot eases from `a` to `b`.
Sprites are character cut-outs projected by the same camera: x, y (plate uv), d (depth 0 far..1 near), size
(half-width in clip units: 0.5 = full frame width), rot (deg).
"""
import json, os, re
P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
tl = json.load(open(f'{P}/data/timeline.json'))
TOTAL = tl['total']

C0 = dict(vx=0.5, vy=0.5, lz=0.0, roll=0, px=0, py=0, pz=0)
def cam(**kw): return {**C0, **kw}
def push(z0=0.0, z1=0.18, **kw): return cam(lz=z0, **kw), cam(lz=z1, pz=0.25, **kw)

def S(t0, t1, plate, a, b, sprites=(), tag=None, shake=0, dref=0.5, video=None):
    return dict(t0=round(t0, 3), dur=round(t1 - t0, 3), plate=plate, a=a, b=b, sprites=list(sprites), tag=tag,
                shake=shake, dref=dref, video=video)

def spr(char, x, y, d, size, rot=0, dx=0, dy=0):
    return dict(char=char, x=x, y=y, d=d, size=size, rot=rot, dx=dx, dy=dy)

E = tl['endCard']
shots = [
    S(0.0, 2.9, 'p3_goblet_macro', *push(0.05, 0.32, vx=0.5, vy=0.55), dref=0.8),
    S(2.9, 5.9, 'p7_aisle_back', cam(lz=0.05, vx=0.48), cam(lz=0.16, vx=0.5, px=0.02, pz=0.2),
      [spr('vespera', 0.62, 0.66, 0.9, 0.5)], tag='CLEOPATRA VII · "VESPERA"', dref=0.85),
    S(5.9, 8.9, None, None, None, video='plates/hero_dolly.mp4'),
    S(8.9, 11.3, 'p6_dais', *push(0.0, 0.14), [spr('philip', 0.5, 0.58, 0.6, 0.3)], tag='KING PHILIP II', dref=0.6),
    S(11.3, 13.5, 'p2_table_medium', cam(lz=0.1, vx=0.55), cam(lz=0.2, vx=0.5, px=-0.02, pz=0.2),
      [spr('vespera', 0.3, 0.62, 0.9, 0.42)], dref=0.85),
    S(13.5, 16.6, 'p2_table_medium', *push(0.0, 0.22, vy=0.52), [spr('attalus', 0.55, 0.6, 0.7, 0.34, dy=-0.02)],
      tag='ATTALUS · the bride\'s uncle', dref=0.7),
    S(16.6, 20.0, 'p1_hall_wide', *push(0.0, 0.12), dref=0.4),
    S(20.0, 22.85, 'p4_couches_low', *push(0.08, 0.2), [spr('alexander', 0.5, 0.6, 0.85, 0.44)], tag='ALEXANDER · heir of Macedon', dref=0.85),
    S(22.85, 25.3, 'p6_dais', *push(0.15, 0.4), [spr('philip', 0.5, 0.6, 0.7, 0.42)], shake=0.004, dref=0.7),
    S(25.3, 27.7, 'p4_couches_low', cam(lz=0.2, vx=0.45), cam(lz=0.12, vx=0.5, px=0.02),
      [spr('alexander', 0.42, 0.62, 0.85, 0.38)], dref=0.85),
    S(27.7, 29.7, 'p4_couches_low', *push(0.1, 0.5, vy=0.45), shake=0.008, dref=0.6),
    S(29.7, 31.65, 'p1_hall_wide', cam(lz=0.15), cam(lz=0.05), dref=0.4),
    S(31.65, 34.7, 'p7_aisle_back', *push(0.05, 0.2), [spr('alexander', 0.55, 0.64, 0.9, 0.48)], dref=0.9),
    S(34.7, 37.85, 'p4_couches_low', *push(0.2, 0.45, vy=0.5), [spr('philip', 0.48, 0.78, 0.7, 0.22, rot=78)], dref=0.6),
    S(37.85, 40.3, 'p1_hall_wide', cam(lz=0.2), cam(lz=0.04), dref=0.4),
    S(40.3, 42.7, 'p5_doorway_guard', *push(0.0, 0.1), [spr('pausanias', 0.62, 0.6, 0.6, 0.3)], tag='PAUSANIAS · royal bodyguard', dref=0.6),
    S(42.7, 45.7, 'p5_doorway_guard', *push(0.25, 0.55, vx=0.6, vy=0.52), [spr('pausanias', 0.62, 0.6, 0.6, 0.3)], dref=0.6),
    S(45.7, E, 'p7_aisle_back', *push(0.1, 0.3), [spr('vespera', 0.55, 0.64, 0.9, 0.52)], dref=0.9),
]
end_card = dict(t0=E, dur=round(TOTAL - E, 3), plate='p6_dais', lines=['SECRETIVE HISTORY', 'PART 1 · THE WEDDING FEAST', 'Follow for Part 2'])

# captions: 3-7 word chunks, words timed by character share of the line (no forced aligner yet)
caps = []
for ln in tl['lines']:
    words = ln['text'].split()
    weights = [len(re.sub(r'\W', '', w)) + 2 for w in words]
    tot, t, per = sum(weights), ln['start'], []
    for w, k in zip(words, weights):
        d = ln['dur'] * k / tot; per.append(dict(w=w, s=round(t, 3), e=round(t + d, 3))); t += d
    chunk = []
    for i, w in enumerate(per):
        chunk.append(w)
        brk = re.search(r'[.?!,]$', w['w']) and len(chunk) >= 3
        if len(chunk) >= 7 or brk or i == len(per) - 1:
            caps.append(dict(s=chunk[0]['s'], e=chunk[-1]['e'], mode=ln['mode'], speaker=ln['speaker'], words=chunk))
            chunk = []

json.dump(dict(fps=30, width=1080, height=1920, total=TOTAL, shots=shots, endCard=end_card, captions=caps,
               audio='audio/mix.wav'), open(f'{P}/data/shots.json', 'w'), indent=1)
print(len(shots), 'shots,', len(caps), 'captions, total', TOTAL)
