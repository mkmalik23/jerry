"""Shot list + captions + lip-sync for S001 -> data/shots.json (read by both the HyperFrames and the Remotion edit).

Every shot is a painted still (stills/<name>.png + MiDaS depth) moved by the depth-parallax camera in shortgl.js.
Camera keys: vx, vy (view centre, still uv), lz (ln zoom), roll (deg), px, py (parallax per depth unit), pz (dolly).
face: mouth [x, y, half-w, half-h] and eyes [[x, y, half-w, half-h], ...] in still uv; cues = Rhubarb mouth shapes
for dialogue spoken on camera. Inner monologue keeps the mouth closed (brand/style.md).
"""
import json, os, re, subprocess
P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ROOT = os.path.abspath(os.path.join(P, '..', '..'))
RHUBARB = f'{ROOT}/tools/rhubarb/Rhubarb-Lip-Sync-1.14.0-Linux/rhubarb'
tl = json.load(open(f'{P}/data/timeline.json'))
TOTAL, E = tl['total'], tl['endCard']
LINES = {l['id']: l for l in tl['lines']}


def cues(line_id):
    """Rhubarb visemes for one voice line, shifted to timeline time: [[start, end, shape], ...]"""
    ln = LINES[line_id]
    cache = f'{P}/data/visemes_{line_id}.json'
    if not os.path.exists(cache):
        txt = f'{P}/data/_dialog.txt'; open(txt, 'w').write(ln['text'])
        subprocess.run([RHUBARB, '-f', 'json', '-r', 'phonetic', '--dialogFile', txt, '-o', cache,
                        f'{P}/public/{ln["file"]}'], check=True, capture_output=True)
    return [[round(ln['start'] + c['start'], 3), round(ln['start'] + c['end'], 3), c['value']]
            for c in json.load(open(cache))['mouthCues']]


FACES = {   # measured on the 1080x1920 stills
    'vespera_mcu': dict(mouth=[0.560, 0.3266, 0.028, 0.0042], eyes=[[0.474, 0.259, 0.032, 0.0073], [0.616, 0.255, 0.032, 0.0073]]),
    'philip_cu': dict(mouth=[0.648, 0.421, 0.042, 0.0052], eyes=[[0.551, 0.321, 0.028, 0.0057], [0.708, 0.3245, 0.028, 0.0057]]),
    'alexander': dict(mouth=[0.69, 0.508, 0.02, 0.004]),
}
C0 = dict(vx=0.5, vy=0.5, lz=0.0, roll=0, px=0, py=0, pz=0)
def cam(**kw): return {**C0, **kw}


def S(t0, t1, still, a, b, face=None, talk=None, tag=None, shake=0, dref=0.6, life=1):
    f = dict(FACES.get(face, {})) if face else {}
    if talk: f['cues'] = sum((cues(i) for i in talk), [])
    return dict(t0=round(t0, 3), dur=round(t1 - t0, 3), plate=f'stills/{still}', a=a, b=b, sprites=[], face=f,
                tag=tag, shake=shake, dref=dref, life=life, video=None)


shots = [
    # L01 cold open: Vespera's POV at the feast, then her face (inner voice, mouth closed)
    S(0.0, 2.9, 'goblet_pov', cam(lz=0.04, vy=0.52), cam(lz=0.2, vy=0.48, pz=0.3), dref=0.7),
    S(2.9, 5.9, 'vespera_mcu', cam(lz=0.12, vy=0.36), cam(lz=0.3, vy=0.33, pz=0.25, px=0.01),
      face='vespera_mcu', tag='CLEOPATRA VII · "VESPERA"', dref=0.75),
    # L02 Pella, the court, the king
    S(5.9, 8.9, 'courtiers', cam(lz=0.1, vx=0.45), cam(lz=0.16, vx=0.55, px=-0.03), dref=0.65),
    S(8.9, 11.3, 'philip_ots', cam(lz=0.05), cam(lz=0.22, vx=0.56, vy=0.42, pz=0.25), tag='KING PHILIP II', dref=0.55),
    S(11.3, 13.5, 'vespera_mcu', cam(lz=0.45, vy=0.3), cam(lz=0.6, vy=0.29, pz=0.2), face='vespera_mcu', dref=0.75),
    # L03 Attalus' toast, the silence
    S(13.5, 16.6, 'courtiers', cam(lz=0.55, vx=0.36, vy=0.47), cam(lz=0.75, vx=0.33, vy=0.46, pz=0.2),
      tag="ATTALUS · the bride's uncle", dref=0.7),
    S(16.6, 20.0, 'goblet_pov', cam(lz=0.3, vy=0.45), cam(lz=0.1, vy=0.5, pz=0.2), dref=0.7),
    # L04 Alexander answers (lip-sync), L05 Philip roars (lip-sync + shake)
    S(20.0, 22.85, 'courtiers', cam(lz=0.6, vx=0.66, vy=0.5), cam(lz=0.75, vx=0.68, vy=0.5, pz=0.2),
      face='alexander', talk=['L04'], tag='ALEXANDER · heir of Macedon', dref=0.7),
    S(22.85, 27.7, 'philip_cu', cam(lz=0.05, vy=0.42), cam(lz=0.3, vy=0.42, pz=0.25), face='philip_cu', talk=['L05'],
      shake=0.003, dref=0.7),
    # L06 sword drawn, the fall
    S(27.7, 29.7, 'philip_ots', cam(lz=0.2, vx=0.58, vy=0.42), cam(lz=0.55, vx=0.6, vy=0.45, roll=-4), shake=0.007, dref=0.55),
    S(29.7, 31.65, 'goblet_pov', cam(lz=0.15, roll=0), cam(lz=0.3, roll=6, vy=0.55), shake=0.004, dref=0.7),
    # L07 Alexander's insult (lip-sync), Philip humiliated
    S(31.65, 34.7, 'courtiers', cam(lz=0.75, vx=0.68, vy=0.5), cam(lz=0.85, vx=0.69, vy=0.5, pz=0.2),
      face='alexander', talk=['L07'], dref=0.7),
    S(34.7, 37.85, 'philip_drink', cam(lz=0.1, vy=0.45), cam(lz=0.3, vy=0.42, pz=0.25), dref=0.7),
    # L08-L09 the guard who doesn't laugh (Pausanias), Vespera's decision
    S(37.85, 40.3, 'courtiers', cam(lz=0.1, vx=0.5), cam(lz=0.5, vx=0.63, vy=0.4, pz=0.2), dref=0.6),
    S(40.3, 42.7, 'courtiers', cam(lz=0.9, vx=0.65, vy=0.385), cam(lz=1.05, vx=0.65, vy=0.385, pz=0.15),
      tag='PAUSANIAS · royal bodyguard', dref=0.55),
    S(42.7, 45.7, 'courtiers', cam(lz=1.05, vx=0.65, vy=0.385), cam(lz=1.2, vx=0.65, vy=0.38), dref=0.55),
    S(45.7, E, 'vespera_mcu', cam(lz=0.3, vy=0.32), cam(lz=0.65, vy=0.29, pz=0.3), face='vespera_mcu', dref=0.75),
]
end_card = dict(t0=E, dur=round(TOTAL - E, 3), plate='stills/courtyard',
                lines=['SECRETIVE HISTORY', 'PART 1 · THE WEDDING FEAST', 'Follow for Part 2'])

# captions: 3-5 word chunks, words timed by character share of the line (no forced aligner yet)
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
        if len(chunk) >= 5 or brk or i == len(per) - 1:
            caps.append(dict(s=chunk[0]['s'], e=chunk[-1]['e'], mode=ln['mode'], speaker=ln['speaker'], words=chunk))
            chunk = []

json.dump(dict(fps=30, width=1080, height=1920, total=TOTAL, shots=shots, endCard=end_card, captions=caps,
               audio='audio/mix.wav'), open(f'{P}/data/shots.json', 'w'), indent=1)
print(len(shots), 'shots,', len(caps), 'captions, total', TOTAL, '| cues:', sum(len(s['face'].get('cues', [])) for s in shots))
