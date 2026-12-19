"""S001 Tier A: shot list -> data/shots.json + index.html (HyperFrames composition).

Every frame is drawn by render(t) in the page: Blender plate with a slow camera push and depth blur,
round-head puppets (figures rig + puppet.js), dust and bokeh, fate clock, source badges, tags, captions.
usage: python scripts/build_short.py
"""
import json, os, re

P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
W, H = 1080, 1920
tl = json.load(open(f'{P}/data/timeline.json'))
cast = json.load(open(f'{P}/data/cast.json'))
LN = {l['id']: l for l in tl['lines']}
TOTAL = round(tl['total'], 2)

cast['bride'] = {'pup': {'body': 'f', 'hair': 'curls', 'hairCol': '#3b2618', 'outfit': 'gown', 'cloth': '#f1ece4', 'flat': True, 'trim': '#e7b555', 'lips': '#a8444f'}}
cast['guest'] = {'shadow': True, 'pup': {'body': 'm', 'hair': 'short', 'outfit': 'chiton', 'cloak': '#1a1730'}}
cast['guestf'] = {'shadow': True, 'pup': {'body': 'f', 'hair': 'bob', 'outfit': 'gown'}}
SPEAKER = {'cleopatra': 'cleopatra', 'alexander': 'alexander', 'king_philip_ii': 'philip'}


def cues(line_id, t0):
    """Rhubarb cues for a line, shifted into shot-local time."""
    ln = LN[line_id]; c = json.load(open(f'{P}/data/vis_{line_id}.json'))['mouthCues']
    return [[round(ln['start'] + q['start'] - t0, 3), q['value']] for q in c]


def A(who, x, gy, s, keys, face=1, talk=(), **kw):
    """Actor. gy = ground line in px (feet); keys in shot-local seconds; first key gets x/y/face."""
    a = {**json.loads(json.dumps(cast[who])), 's': s, 'who': who}
    a.pop('label', None)
    k0 = {'t': 0, 'x': x, 'y': gy - 53 * s, 'pose': 'standing', 'expr': 'neutral', 'face': face}
    k0.update(keys[0] if keys else {})
    a['keys'] = [k0] + [dict(k) for k in keys[1:]]
    a['_talk'] = list(talk); a.update(kw)
    return a


shots = []


def S(t0, t1, plate, actors=(), z=(1.0, 1.06), pan=(0, 0), blur=2.2, **kw):
    shots.append(dict(t0=t0, t1=t1, plate=plate, z=z, pan=pan, blur=blur, actors=list(actors), **kw))


# ---------------- shot list (times in seconds, from data/timeline.json) ----------------
GY = 1560
S(0.0, 7.0, 'theatre', [
    A('philip', 140, GY, 4.6, [{}, {'t': 4.3, 'x': 400, 'move': 'walk'}, {'t': 4.6, 'pose': 'standing'}, {'t': 5.5, 'expr': 'surprised', 'face': 1}]),
    A('pausanias', 1250, GY, 4.6, [{'face': -1}, {'t': 4.0, 'x': 1250}, {'t': 5.3, 'x': 790, 'move': 'run', 'expr': 'determined'}, {'t': 5.5, 'pose': 'dagger', 'item': 'dagger', 'irot': 0}]),
], z=(1.0, 1.12), clock=dict(who='philip', t0=1.2), flash=6.3, tint='#ff3b2f')
S(7.0, 12.5, 'hall_dais', [A('cleopatra', 560, 2560, 11, [{'pose': 'hands_hips'}, {'t': 2.2, 'expr': 'smirk'}], talk=['L01'])],
  z=(1.04, 1.12), title=('ONE YEAR EARLIER', 0.15, 1.7), tag=('CLEOPATRA · THE NARRATOR', 2.0, 4.6))
S(12.5, 16.6, 'hall_wide', [
    A('guest', 150, 1760, 5.0, [{'face': 1}], blur=6), A('guestf', 960, 1760, 5.0, [{'face': -1}], blur=6),
    A('bride', 640, 1470, 3.6, [{'face': -1, 'expr': 'happy'}]),
    A('philip', 420, 1470, 3.6, [{'face': 1, 'expr': 'happy', 'pose': 'holding', 'item': 'cup'}, {'t': 2.5, 'pose': 'hold_up'}]),
], z=(1.0, 1.08), tag=('PELLA · 337 BC', 0.3, 3.6))
S(16.6, 20.3, 'hall_dais', [A('philip', 540, 2520, 10.5, [{'expr': 'happy', 'face': -1}, {'t': 1.8, 'expr': 'neutral'}])],
  z=(1.02, 1.1), tag=('KING PHILIP II', 0.2, 2.4), clock=dict(who='philip', t0=0.9))
S(20.3, 24.6, 'hall_couch', [A('attalus', 470, 1880, 7.2, [{'pose': 'holding', 'item': 'cup', 'face': 1}, {'t': 1.0, 'pose': 'hold_up', 'expr': 'smirk'}])],
  z=(1.0, 1.08), tag=('ATTALUS · THE BRIDE\'S UNCLE', 0.3, 2.8), badge=('Plutarch, Life of Alexander 9', 1.0, 4.2))
S(24.6, 26.8, 'hall_low', [
    A('guest', 220, 1640, 4.2, [{'face': 1}], blur=3), A('guestf', 420, 1600, 3.6, [{'face': 1}], blur=3),
    A('guest', 700, 1600, 3.6, [{'face': -1}], blur=3), A('guest', 900, 1660, 4.4, [{'face': -1}], blur=3)], z=(1.0, 1.05), quiet=True)
S(26.8, 31.9, 'hall_low', [A('alexander', 560, 1760, 6.6, [{'pose': 'crouch', 'expr': 'sad', 'face': -1}, {'t': 1.4, 'pose': 'standing', 'expr': 'determined'}])],
  z=(1.0, 1.1), tag=('ALEXANDER · AGE 19', 1.6, 4.6))
S(31.9, 34.7, 'hall_door', [A('alexander', 540, 2520, 11, [{'expr': 'angry', 'face': 1}, {'t': 0.5, 'pose': 'pointing'}], talk=['L04'])], z=(1.04, 1.12))
S(34.7, 37.5, 'hall_couch', [
    A('alexander', 250, 1780, 5.4, [{'face': 1, 'expr': 'angry', 'pose': 'hold_up', 'item': 'cup'}, {'t': 0.85, 'pose': 'point_fwd', 'item': None}]),
    A('attalus', 830, 1780, 5.4, [{'face': -1, 'expr': 'smirk'}, {'t': 1.05, 'pose': 'crouch', 'expr': 'surprised'}]),
], z=(1.0, 1.05), cup=(0.85, 1.25, [330, 1240], [800, 1180]))
S(37.5, 42.3, 'hall_dais', [A('philip', 540, 2520, 10.5, [{'expr': 'angry', 'face': -1}, {'t': 1.9, 'pose': 'dagger', 'item': 'sword'}], talk=['L05'])], z=(1.02, 1.14))
S(42.3, 46.2, 'hall_low', [A('philip', 200, 1760, 5.6, [{'face': 1, 'expr': 'angry', 'pose': 'dagger', 'item': 'sword'}, {'t': 1.4, 'x': 560, 'move': 'run'},
                                                        {'t': 1.75, 'pose': 'lying', 'y': 1640 - 12 * 5.6, 'rot': 0, 'expr': 'surprised', 'item': None}])], z=(1.0, 1.06), thud=2.4)
S(46.2, 49.6, 'hall_door', [A('alexander', 540, 2520, 11, [{'expr': 'smirk', 'face': 1, 'pose': 'present'}], talk=['L07'])], z=(1.03, 1.1))
S(49.6, 52.5, 'hall_low', [A('philip', 520, 1760, 5.6, [{'face': 1, 'expr': 'worried', 'pose': 'lying', 'y': 1760 - 12 * 5.6}])], z=(1.04, 1.16))
S(52.5, 55.6, 'hall_wide', [
    A('attalus', 330, 1520, 4.0, [{'face': 1, 'expr': 'laughing', 'pose': 'holding', 'item': 'cup'}]),
    A('guest', 600, 1500, 3.8, [{'face': -1, 'expr': 'laughing'}], blur=2), A('guestf', 790, 1540, 4.0, [{'face': -1}], blur=2),
    A('guest', 120, 1780, 5.4, [{'face': 1}], blur=7)], z=(1.0, 1.06))
S(55.6, 58.0, 'hall_door', [A('pausanias', 620, 1720, 6.0, [{'face': -1, 'pose': 'arms_crossed'}])], z=(1.0, 1.14))
S(58.0, 62.6, 'hall_door', [A('pausanias', 540, 2520, 11, [{'face': -1, 'expr': 'determined'}])], z=(1.04, 1.12),
  tag=('PAUSANIAS · ROYAL BODYGUARD', 0.3, 3.0), badge=('Diodorus, Library 16.93', 1.2, 4.4))
S(62.6, 66.3, 'hall_couch', [A('attalus', 520, 1880, 7.2, [{'face': -1, 'expr': 'smirk', 'pose': 'holding', 'item': 'cup'}])], z=(1.02, 1.1), blur=3)
S(66.3, 69.4, 'hall_dais', [
    A('philip', 330, 1640, 5.2, [{'face': 1, 'pose': 'present', 'expr': 'neutral'}]),
    A('pausanias', 770, 1640, 5.2, [{'face': -1, 'pose': 'bow', 'expr': 'sad'}])], z=(1.0, 1.06))
S(69.4, 71.5, 'hall_wide', [A('attalus', 540, 1560, 5.0, [{'face': 1, 'pose': 'hands_hips', 'expr': 'happy'}], glow=.0)], z=(1.02, 1.1))
S(71.5, 75.8, 'hall_door', [A('cleopatra', 540, 2560, 11, [{'face': -1, 'pose': 'hands_hips', 'gaze': [-1.4, 0]}, {'t': 3.0, 'expr': 'smirk', 'gaze': [0, 0]}], talk=['L11'])],
  z=(1.03, 1.13), clock=dict(who='corner', t0=0.3))
S(75.8, TOTAL, 'hall_wide', [], z=(1.08, 1.12), blur=9, end=True)

# lip-sync cues per actor
for sh in shots:
    for a in sh['actors']:
        v = []
        for lid in a.pop('_talk'):
            v += cues(lid, sh['t0'])
        if v:
            a['vis'] = v

# captions: 3-5 word chunks; words spread over the voiced parts of each line (Rhubarb non-silence spans)
caps = []
for ln in tl['lines']:
    c = json.load(open(f'{P}/data/vis_{ln["id"]}.json'))['mouthCues']
    spans = [(ln['start'] + q['start'], ln['start'] + q['end']) for q in c if q['value'] != 'X'] or [(ln['start'], ln['start'] + ln['dur'])]
    speech = sum(b - a for a, b in spans)
    words = ln['text'].split(); wts = [len(re.sub(r'\W', '', w)) + 2 for w in words]; tot = sum(wts)

    def at(u):  # u in [0,1] of voiced time -> clock time
        r = u * speech
        for a, b in spans:
            if r <= b - a:
                return a + r
            r -= b - a
        return spans[-1][1]
    acc, per = 0, []
    for w, k in zip(words, wts):
        per.append(dict(w=w, s=round(at(acc / tot), 3), e=round(at((acc + k) / tot), 3))); acc += k
    chunk = []
    for i, w in enumerate(per):
        chunk.append(w)
        if len(chunk) >= 5 or (re.search(r'[.?!,]$', w['w']) and len(chunk) >= 3) or i == len(per) - 1:
            caps.append(dict(s=chunk[0]['s'], e=chunk[-1]['e'] + 0.15, mode=ln['mode'], words=chunk)); chunk = []
for a, b in zip(caps, caps[1:]):
    a['e'] = min(a['e'], b['s'] - 0.02)

D = dict(W=W, H=H, total=TOTAL, shots=shots, caps=caps, plates=sorted({s['plate'] for s in shots}),
         end=dict(l0='SECRETIVE HISTORY', l1='PART 2 · THE BODYGUARD', l2='Follow so you don\'t miss it'))
json.dump(D, open(f'{P}/data/shots.json', 'w'), indent=1)

page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width={W}, height={H}" />
<title>S001 The Wedding Feast — Tier A</title>
<script src="public/lib/gsap.min.js"></script>
<script src="public/lib/figures.js"></script>
<script src="public/lib/puppet.js"></script>
<script src="public/lib/stage.js"></script>
<style>
{open(f'{P}/public/fonts/fonts.css').read()}
{open(f'{P}/public/lib/stage.css').read()}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="{W}" data-height="{H}" data-fps="30">
  <div id="stage" class="clip" data-start="0" data-duration="{TOTAL}" data-track-index="1"></div>
  <audio id="mix" class="clip" src="public/audio/mix.wav" data-start="0" data-duration="{TOTAL}" data-volume="1" data-track-index="3"></audio>
</div>
<script>
  const DATA = {json.dumps(D)};
  const tl = gsap.timeline({{ paused: true }});
  Stage(document.getElementById('stage'), DATA).then(st => {{
    const proxy = {{ t: 0 }};
    tl.to(proxy, {{ t: {TOTAL}, duration: {TOTAL}, ease: 'none', onUpdate: () => st.render(proxy.t) }}, 0);
    st.render(0);
    window.__timelines = window.__timelines || {{}};
    window.__timelines["main"] = tl;
    tl.seek(0);
  }});
</script>
</body>
</html>
'''
open(f'{P}/index.html', 'w').write(page)
json.dump({'$schema': 'https://hyperframes.heygen.com/schema/hyperframes.json', 'paths': {'assets': 'public'}}, open(f'{P}/hyperframes.json', 'w'), indent=2)
print(len(shots), 'shots,', len(caps), 'captions, total', TOTAL)
