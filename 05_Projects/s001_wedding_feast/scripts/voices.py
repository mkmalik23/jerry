"""Render every script line with the locked Kokoro voice cast -> public/audio/*.wav + data/timeline.json"""
import json, os, numpy as np, soundfile as sf
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice_tags import synth, auto_tag
TAGS = os.environ.get('TAGS', '1') == '1'   # TAGS=0 for the plain Kokoro read
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
cast = json.load(open(f'{ROOT}/brand/voice_cast.json'))['lockedCast']
script = json.load(open(f'{P}/data/script.json'))
GAP = {'monologue': 0.35, 'dialogue': 0.25}
t, out = 0.6, []          # 0.6 s of room tone before the first line
for ln in script['lines']:
    c = cast[ln['cast']]
    said = ln.get('tagged') or (auto_tag(ln['text']) if TAGS else ln['text'])
    audio, sr = synth(said, ln['cast'], ln['mode']), 24000
    f = f'audio/{ln["id"]}.wav'; sf.write(f'{P}/public/{f}', audio, sr)
    d = len(audio) / sr
    out.append({**ln, 'said': said, 'speaker': c['displayName'], 'file': f, 'start': round(t, 3), 'dur': round(d, 3)})
    t += d + GAP[ln['mode']]
    if ln['id'] in ('H01', 'L03', 'L05', 'L08'): t += 0.6   # beats: hook cut, silence, sword, guard reveal
json.dump({'lines': out, 'endCard': round(t + 0.2, 3), 'total': round(t + 3.2, 3)}, open(f'{P}/data/timeline.json', 'w'), indent=1)
print(f'total {t+3.2:.1f}s'); [print(o['id'], o['start'], o['dur']) for o in out]
