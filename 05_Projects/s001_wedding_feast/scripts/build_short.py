"""S001: voice timeline -> data/storyboard.json (master-spec schema) + data/shots.json (renderer) + index.html.

Every cut, gesture and signature SFX is anchored to a word of the voice track (never guessed):
word times come from Rhubarb's voiced spans per line (Whisper is not reachable from this machine).
usage: python scripts/build_short.py
"""
import json, os, re

P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
W, H = 1080, 1920
tl = json.load(open(f'{P}/data/timeline.json'))
cast = json.load(open(f'{P}/data/cast.json'))
LN = {l['id']: l for l in tl['lines']}
TOTAL = round(tl['total'], 2)

cast['bride'] = {'pup': {'body': 'f', 'hair': 'curls', 'hairCol': '#3B2618', 'outfit': 'gown', 'cloth': '#E9E4DA', 'trim': '#E7B555'}}
cast['guest'] = {'shadow': True, 'pup': {'body': 'm', 'hair': 'short', 'outfit': 'chiton', 'cloak': '#2B3046'}}
cast['guestf'] = {'shadow': True, 'pup': {'body': 'f', 'hair': 'bob', 'outfit': 'gown'}}

# ---------- word timing: words spread over each line's voiced spans ----------
WORDS = {}
for ln in tl['lines']:
    c = json.load(open(f'{P}/data/vis_{ln["id"]}.json'))['mouthCues']
    spans = [(ln['start'] + q['start'], ln['start'] + q['end']) for q in c if q['value'] != 'X'] or [(ln['start'], ln['start'] + ln['dur'])]
    speech = sum(b - a for a, b in spans)
    words = ln['text'].split(); wts = [len(re.sub(r'\W', '', w)) + 2 for w in words]; tot = sum(wts)

    def at(u):
        r = u * speech
        for a, b in spans:
            if r <= b - a:
                return a + r
            r -= b - a
        return spans[-1][1]
    acc, per = 0, []
    for w, k in zip(words, wts):
        per.append(dict(w=w, s=round(at(acc / tot), 3), e=round(at((acc + k) / tot), 3))); acc += k
    WORDS[ln['id']] = per


# words.json (workflow patch §2 format): every spoken word on the master clock
json.dump([dict(w=w['w'], s=w['s'], e=w['e']) for lid in WORDS for w in WORDS[lid]], open(f'{P}/data/words.json', 'w'))


def wt(lid, word, n=0, end=False):
    """Time of the n-th occurrence of `word` in line `lid`."""
    hits = [w for w in WORDS[lid] if re.sub(r'\W', '', w['w']).lower() == word.lower()]
    return hits[n]['e' if end else 's']


cut = lambda lid: round(LN[lid]['start'] - 0.25, 3)
END = lambda lid: LN[lid]['start'] + LN[lid]['dur']


def cues(line_id, t0):
    ln = LN[line_id]; c = json.load(open(f'{P}/data/vis_{line_id}.json'))['mouthCues']
    return [[round(ln['start'] + q['start'] - t0, 3), q['value']] for q in c]


def A(who, x, gy, s, keys, face=1, talk=(), **kw):
    """Actor. gy = floor line in px; keys in shot-local seconds."""
    a = {**json.loads(json.dumps(cast[who])), 's': s, 'who': who}
    a.pop('label', None)
    k0 = {'t': 0, 'x': x, 'y': gy - 53 * s, 'pose': 'standing', 'expr': 'neutral', 'face': face}
    k0.update(keys[0] if keys else {})
    a['keys'] = [k0] + [dict(k) for k in keys[1:]]
    a['_talk'] = list(talk); a['_gy'] = gy; a.update(kw)
    return a


FALL_Y = lambda gy, s: gy + 16 * s   # hip height for the 'fallen' pose (sitting slumped on the floor)
shots, SFX = [], []


def S(t0, t1, plate, actors=(), z=(1.0, 1.06), pan=None, blur=2.5, **kw):
    t0, t1 = round(t0, 3), round(t1, 3)
    pan = pan if pan is not None else ((-30, 0) if len(shots) % 2 else (30, 0))
    shots.append(dict(t0=t0, t1=t1, plate=plate, z=z, pan=pan, blur=blur, actors=list(actors), **kw))
    return t0


BRIEFS = []


def CAM(t0, title, start, track, keys):
    """Word-locked camera (workflow patch §2). keys: (global time, z, px, py, landmark) -> shot-local camk + a written brief."""
    BRIEFS.append(dict(title=title, t0=t0, start=start, track=track, marks=[(round(k[0], 2), k[4]) for k in keys]))
    return [dict(t=round(k[0] - t0, 3), z=k[1], px=k[2], py=k[3]) for k in keys]


def sfx(name, t, vol):
    SFX.append(dict(file=name, at=round(t, 3), volume=vol))


# ---------------- shot list ----------------
GY = 1560
t_never = wt('H01', 'never')
t0 = S(0, cut('L01'), 'theatre', [
    A('philip', 140, GY, 4.6, [{}, {'t': round(wt('H01', 'without') + .3, 2), 'x': 400, 'move': 'walk'}, {'t': round(t_never, 2), 'expr': 'surprised'}]),
    A('pausanias', 1250, GY, 4.6, [{'face': -1}, {'t': round(t_never - 1.3, 2), 'x': 1250}, {'t': round(t_never - .1, 2), 'x': 790, 'move': 'run', 'expr': 'determined'},
                                   {'t': round(t_never + .15, 2), 'pose': 'dagger', 'item': 'dagger'}]),
], z=(1.0, 1.12), clock=dict(who='philip', t0=1.2), flash=round(wt('H01', 'out') + .1, 2), tint='#D92B2B',
  camk=CAM(0, 'S01 Hook: the theatre at Aegae', 'Wide on the empty theatre, centred, as "Aegae" lands (z 1.0).',
           'Leans left to meet Philip as he walks in, recentres when Pausanias breaks into a run, then snaps in on the strike.',
           [(0, 1.0, 0, 0, 'shot start'), (wt('H01', 'Aegae'), 1.0, 0, 0, '"Aegae" - hold wide'), (wt('H01', 'without'), 1.08, 40, 0, '"without" - lean to Philip (left)'),
            (wt('H01', 'never'), 1.1, 0, 0, '"never" - recentre as the bodyguard runs'), (wt('H01', 'out') + .1, 1.2, -60, 0, '"out." - snap push on the strike + red flash'),
            (cut('L01'), 1.23, -66, 0, 'cut')]))
sfx('chime', 1.2, .22); sfx('sting', wt('H01', 'out') + .1, .45)

t0 = S(cut('L01'), cut('L02'), 'hall_dais', [A('cleopatra', 560, 2560, 11, [{'pose': 'hands_hips'}, {'t': round(wt('L01', 'once', 1) - cut('L01'), 2), 'expr': 'smirk'}], talk=['L01'])],
       z=(1.04, 1.12), title=('ONE YEAR EARLIER', 0.15, 1.7), tag=('CLEOPATRA · THE NARRATOR', 2.0, 4.6))
t_and = wt('L02', 'and') - .1
t0 = S(cut('L02'), t_and, 'hall_wide', [
    A('guest', 150, 1760, 5.0, [{'face': 1}]), A('guestf', 960, 1760, 5.0, [{'face': -1}]),
    A('bride', 640, 1470, 3.6, [{'face': -1, 'expr': 'happy'}]),
    A('philip', 420, 1470, 3.6, [{'face': 1, 'expr': 'happy', 'pose': 'holding', 'item': 'cup'}, {'t': 2.5, 'pose': 'hold_up'}])],
    z=(1.0, 1.08), tag=('PELLA · 337 BC', 0.3, 3.6))
t0 = S(t_and, cut('L03'), 'hall_dais', [A('philip', 540, 2520, 10.5, [{'expr': 'happy', 'face': -1}, {'t': 1.2, 'expr': 'neutral'}])],
       z=(1.02, 1.1), tag=('KING PHILIP II', 0.2, 2.4), clock=dict(who='philip', t0=round(wt('L02', 'ends') - t_and, 2)))
sfx('chime', wt('L02', 'ends'), .24)
t_hall = wt('L03', 'hall') - .3
t0 = S(cut('L03'), t_hall, 'hall_couch', [A('attalus', 470, 1880, 7.2, [{'pose': 'holding', 'item': 'cup', 'face': 1}, {'t': round(wt('L03', 'raises') - cut('L03'), 2), 'pose': 'hold_up', 'expr': 'smirk'}])],
       z=(1.0, 1.08), tag=('ATTALUS · THE BRIDE\'S UNCLE', 0.3, 2.8), badge=('Plutarch, Life of Alexander 9', 1.0, 4.4))
t0 = S(t_hall, cut('L03b'), 'hall_low', [
    A('guest', 220, 1640, 4.2, [{'face': 1}]), A('guestf', 420, 1600, 3.6, [{'face': 1}]),
    A('guest', 700, 1600, 3.6, [{'face': -1}]), A('guest', 900, 1660, 4.4, [{'face': -1}])], z=(1.0, 1.05), quiet=True)
t0 = S(cut('L03b'), cut('L04'), 'hall_low', [A('alexander', 560, 1760, 6.6, [{'pose': 'crouch', 'expr': 'sad', 'face': -1, 'y': 1760 - 31 * 6.6}, {'t': round(wt('L03b', 'alexander') - cut('L03b') - .3, 2), 'y': 1760 - 31 * 6.6}, {'t': round(wt('L03b', 'alexander') - cut('L03b'), 2), 'pose': 'standing', 'expr': 'determined', 'y': 1760 - 53 * 6.6}])],
       z=(1.0, 1.1), tag=('ALEXANDER · AGE 19', round(wt('L03b', 'alexander') - cut('L03b'), 2), 4.6))
t0 = S(cut('L04'), cut('L04b'), 'hall_door', [A('alexander', 540, 2520, 11, [{'expr': 'angry', 'face': 1}, {'t': round(wt('L04', 'bastard') - cut('L04'), 2), 'pose': 'pointing'}], talk=['L04'])], z=(1.04, 1.12))
t0 = cut('L04b'); th = round(wt('L04b', 'hurls') - t0, 2)
S(t0, cut('L05'), 'hall_couch', [
    A('alexander', 250, 1780, 5.4, [{'face': 1, 'expr': 'angry', 'pose': 'hold_up', 'item': 'cup'}, {'t': th, 'pose': 'throw', 'item': None}]),
    A('attalus', 830, 1780, 5.4, [{'face': -1, 'expr': 'smirk'}, {'t': round(th + .42, 2), 'pose': 'recoil', 'expr': 'surprised'}])],
  z=(1.0, 1.05), cup=(th, round(th + .4, 2), [350, 1230], [790, 1170]),
  camk=CAM(t0, 'S09 The cup', 'Framed on Alexander, cup raised (z 1.16, pan left).',
           'Whip-pans right with the flying cup, lands on Attalus as it hits, then pushes in on his face.',
           [(t0, 1.16, 90, 0, 'shot start'), (t0 + th, 1.16, 90, 0, '"hurls" - cup leaves the hand'), (t0 + th + .4, 1.16, -90, 0, 'cup hits (0.4 s flight)'),
            (wt('L04b', 'head'), 1.2, -110, 0, '"head." - push in on the recoil'), (cut('L05'), 1.22, -116, 0, 'cut')]))
sfx('whoosh_short', t0 + th, .12); sfx('clink', t0 + th + .4, .35)
t0 = S(cut('L05'), cut('L06'), 'hall_dais', [A('philip', 540, 2520, 10.5, [{'expr': 'angry', 'face': -1}, {'t': round(wt('L05', 'by') - cut('L05'), 2), 'pose': 'dagger', 'item': 'sword'}], talk=['L05'])], z=(1.02, 1.14))
t0 = cut('L06'); tf = round(wt('L06', 'falls') - t0, 2)
S(t0, cut('L07'), 'hall_low', [A('philip', 200, 1760, 5.6, [{'face': 1, 'expr': 'angry', 'pose': 'dagger', 'item': 'sword'}, {'t': round(tf - .35, 2), 'x': 560, 'move': 'run'},
                                                         {'t': tf, 'pose': 'fallen', 'y': FALL_Y(1760, 5.6), 'expr': 'surprised', 'item': None}])], z=(1.0, 1.06),
  camk=CAM(t0, 'S11 The fall', 'On Philip, sword drawn, frame left (z 1.1).',
           'Drifts right with his charge, then drops in tight the moment he hits the floor.',
           [(t0, 1.1, 50, 0, 'shot start'), (wt('L06', 'sword'), 1.1, 30, 0, '"sword..." - charge begins'), (wt('L06', 'and'), 1.12, 0, 0, '"and" - tracking the charge'),
            (wt('L06', 'falls'), 1.2, -20, -40, '"falls" - drop in on the fall'), (wt('L06', 'couches'), 1.22, -24, -50, '"couches." - settle'), (cut('L07'), 1.22, -24, -50, 'cut')]))
sfx('thud', t0 + tf + .12, .55)
t_cannot = wt('L07', 'cannot') - .2
t0 = S(cut('L07'), t_cannot, 'hall_door', [A('alexander', 540, 2520, 11, [{'expr': 'smirk', 'face': 1, 'pose': 'present'}], talk=['L07'])], z=(1.03, 1.1))
t0 = S(t_cannot, cut('L08'), 'hall_low', [A('philip', 520, 1700, 5.6, [{'face': 1, 'expr': 'worried', 'pose': 'fallen', 'y': FALL_Y(1700, 5.6)}])], z=(1.04, 1.16))
t_but = wt('L08', 'but') - .15
t0 = S(cut('L08'), t_but, 'hall_wide', [
    A('attalus', 330, 1520, 4.0, [{'face': 1, 'expr': 'laughing', 'pose': 'holding', 'item': 'cup'}]),
    A('guest', 600, 1500, 3.8, [{'face': -1}]), A('guestf', 790, 1540, 4.0, [{'face': -1}]),
    A('guest', 120, 1780, 5.4, [{'face': 1}])], z=(1.0, 1.06))
t0 = S(t_but, cut('L09'), 'hall_door', [A('pausanias', 620, 1720, 6.0, [{'face': -1, 'pose': 'arms_crossed'}])], z=(1.0, 1.14))
for k in range(int((cut('L10') - t_but) / 1.05)):
    sfx('heart', t_but + .2 + k * 1.05, .28)
t_and9 = wt('L09', 'and') - .15
t0 = S(cut('L09'), t_and9, 'hall_door', [A('pausanias', 540, 2520, 11, [{'face': -1, 'expr': 'determined'}])], z=(1.04, 1.12),
       tag=('PAUSANIAS · ROYAL BODYGUARD', 0.3, 3.0), badge=('Diodorus, Library 16.93', 1.2, 4.4))
t0 = S(t_and9, cut('L10'), 'hall_couch', [A('attalus', 520, 1880, 7.2, [{'face': -1, 'expr': 'smirk', 'pose': 'holding', 'item': 'cup'}])], z=(1.02, 1.1), blur=3)
t_and10 = wt('L10', 'and') - .15
t0 = S(cut('L10'), t_and10, 'hall_dais', [
    A('philip', 330, 1640, 5.2, [{'face': 1, 'pose': 'present'}]),
    A('pausanias', 770, 1640, 5.2, [{'face': -1, 'pose': 'bow', 'expr': 'sad'}])], z=(1.0, 1.06))
t0 = S(t_and10, cut('L11'), 'hall_wide', [A('attalus', 540, 1560, 5.0, [{'face': 1, 'pose': 'hands_hips', 'expr': 'happy'}])], z=(1.02, 1.1))
t_end = round(END('L11') + .6, 2)
t0 = S(cut('L11'), t_end, 'hall_door', [A('cleopatra', 540, 2560, 11, [{'face': -1, 'pose': 'hands_hips', 'gaze': [-1.4, 0]},
                                                                      {'t': round(wt('L11', 'or') - cut('L11'), 2), 'expr': 'smirk', 'gaze': [0, 0]}], talk=['L11'])],
       z=(1.03, 1.13), clock=dict(who='corner', t0=0.3))
sfx('chime', cut('L11') + .3, .2)
S(t_end, TOTAL, 'hall_wide', [], z=(1.08, 1.12), blur=9, end=True)
sfx('gong', t_end, .35)
for s in shots[1:]:
    if not s.get('end'):
        sfx('whoosh', s['t0'] - .25, .10)

for sh in shots:
    for a in sh['actors']:
        v = []
        for lid in a.pop('_talk'):
            v += cues(lid, sh['t0'])
        if v:
            a['vis'] = v

# ---------- calm captions: one whole phrase at a time (split at punctuation, at most 6 words) ----------
caps = []
for lid, per in WORDS.items():
    chunk = []
    for i, w in enumerate(per):
        chunk.append(w)
        if len(chunk) >= 6 or (re.search(r'[.?!,]$', w['w']) and len(chunk) >= 2) or i == len(per) - 1:
            caps.append(dict(s=chunk[0]['s'] - .05, e=chunk[-1]['e'] + .25, mode=LN[lid]['mode'], text=' '.join(x['w'] for x in chunk))); chunk = []
for a, b in zip(caps, caps[1:]):
    a['e'] = min(a['e'], b['s'] - .02)

# ---------- storyboard.json (master spec §4 schema) ----------
plates_dir = f'{P}/public/plates'
board = dict(meta=dict(title='S001 The Wedding Feast — Part 1', fps=30, width=W, height=H, audio_file='/public/audio/mix.wav', music_file='synthesized in build_audio.py'), shots=[])
for i, sh in enumerate(shots):
    chars = []
    for a in sh['actors']:
        k0 = a['keys'][0]
        chars.append(dict(char_id=a['who'], pose=k0.get('pose', 'standing'), expression_track='auto_lipsync' if a.get('vis') else k0.get('expr', 'neutral'),
                          x=k0['x'], y=a['_gy'], scale=a['s'], flip_x=k0.get('face', 1) < 0, rim_light='crowd' if a.get('shadow') else 'gold band rgba(244,180,41,0.6), 2 px, 0.4 px soft'))
    ui = None
    if sh.get('clock'):
        ui = dict(type='gold_timer', label='PHILIP II · DIES 336 BC · ONE YEAR LEFT', anchor_char=sh['clock']['who'], offset_y=-150)
    board['shots'].append(dict(shot_id=f'S{i + 1:02d}', start_ms=round(sh['t0'] * 1000), end_ms=round(sh['t1'] * 1000), scene_id=sh['plate'],
                               camera=dict(type='word_locked', keys=sh['camk'], brief='data/camera_briefs.md', shake=False) if sh.get('camk') else
                               dict(type='push_in', start_scale=sh['z'][0], end_scale=sh['z'][1], pan_x=[0, sh['pan'][0]], shake=False),
                               characters=chars, ui_overlay=ui,
                               sfx=[dict(file=f['file'] + '.wav', at_ms=round((f['at'] - sh['t0']) * 1000), volume=f['volume']) for f in SFX if sh['t0'] <= f['at'] < sh['t1']]))
    sh['id'] = f'S{i + 1:02d}'
    sh['layers'] = [k for k in ('floor', 'mid', 'fg') if os.path.exists(f'{plates_dir}/{sh["plate"]}_{k}.png')]
json.dump(board, open(f'{P}/data/storyboard.json', 'w'), indent=1)
B = ['# S001 camera briefs (word-locked)', '', 'Times are on the master clock, from `data/words.json`. The renderer follows these keys exactly (`camk` in shots.json).', '']
for b in BRIEFS:
    B += [f"## {b['title']}", '', f"- **Start:** {b['start']}", f"- **Track:** {b['track']}", '- **Word landmarks:**'] + [f'  - {t:.2f} s: {m}' for t, m in b['marks']] + ['']
open(f'{P}/data/camera_briefs.md', 'w').write('\n'.join(B))
for a in [a for sh in shots for a in sh['actors']]:
    a.pop('_gy', None)

D = dict(W=W, H=H, total=TOTAL, shots=shots, caps=caps, sfx=SFX,
         images=sorted({f'{s["plate"]}' for s in shots} | {f'{s["plate"]}_{k}' for s in shots for k in s['layers']}),
         end=dict(l0='SECRETIVE HISTORY', l1='PART 2 · THE BODYGUARD', l2='Follow so you don\'t miss it'))
json.dump(D, open(f'{P}/data/shots.json', 'w'), indent=1)

page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width={W}, height={H}" />
<title>S001 The Wedding Feast</title>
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
print(len(shots), 'shots,', len(caps), 'captions,', len(SFX), 'sfx, total', TOTAL)
