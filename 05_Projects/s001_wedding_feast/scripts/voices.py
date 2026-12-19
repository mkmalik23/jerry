"""Render every script line with the locked Kokoro voice cast -> public/audio/*.wav + data/timeline.json"""
import json, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
cast = json.load(open(f'{ROOT}/brand/voice_cast.json'))['lockedCast']
script = json.load(open(f'{P}/data/script.json'))
k = Kokoro(f'{ROOT}/tools/models/kokoro/kokoro-v1.0.onnx', f'{ROOT}/tools/models/kokoro/voices-v1.0.bin')
GAP = {'monologue': 0.35, 'dialogue': 0.25}
t, out = 0.6, []          # 0.6 s of room tone before the first line
for ln in script['lines']:
    c = cast[ln['cast']]
    style = c.get(ln['mode'] + 'Style', {})
    speed = style.get('speed', c['speed'])
    voice = sum(k.get_voice_style(v['voice']) * v['weight'] for v in c['kokoroBlend'])
    audio, sr = k.create(ln['text'], voice=voice, speed=speed, lang=c.get('lang', 'en-us'))
    audio = audio / max(1e-6, np.abs(audio).max()) * 0.7     # peak-normalize to ~-3 dBFS
    f = f'audio/{ln["id"]}.wav'; sf.write(f'{P}/public/{f}', audio, sr)
    d = len(audio) / sr
    out.append({**ln, 'speaker': c['displayName'], 'file': f, 'start': round(t, 3), 'dur': round(d, 3)})
    t += d + GAP[ln['mode']]
    if ln['id'] in ('H01', 'L03', 'L05', 'L08'): t += 0.6   # beats: hook cut, silence, sword, guard reveal
json.dump({'lines': out, 'endCard': round(t + 0.2, 3), 'total': round(t + 3.2, 3)}, open(f'{P}/data/timeline.json', 'w'), indent=1)
print(f'total {t+3.2:.1f}s'); [print(o['id'], o['start'], o['dur']) for o in out]
