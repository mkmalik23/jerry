"""Kokoro with delivery tags. Kokoro has no built-in emotion tags, so tags are rendered as separate
segments with their own speed / gain, joined with real pauses.

Tags (in script text):  [pause=0.4]   [slow]...[/slow]   [soft]...[/soft]   [strong]...[/strong]
auto_tag(text) adds them from punctuation and content: ellipses -> pause, dates and lone names -> slow,
the clause after a final ellipsis -> soft.

usage: python scripts/voice_tags.py ab      -> public/audio/ab_tags.wav (plain then tagged, 4 lines)
"""
import json, os, re, sys, numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SR = 24000
_k = None


def kokoro():
    global _k
    if _k is None:
        from kokoro_onnx import Kokoro
        _k = Kokoro(f'{ROOT}/tools/models/kokoro/kokoro-v1.0.onnx', f'{ROOT}/tools/models/kokoro/voices-v1.0.bin')
    return _k


def voice_of(cast_key, mode):
    c = json.load(open(f'{ROOT}/brand/voice_cast.json'))['lockedCast'][cast_key]
    k = kokoro()
    style = c.get(mode + 'Style', {})
    return sum(k.get_voice_style(v['voice']) * v['weight'] for v in c['kokoroBlend']), style.get('speed', c['speed']), c.get('lang', 'en-us')


def auto_tag(text):
    t = text
    t = re.sub(r"\b(three|four|five|six)[ -](\w+)[ -]?(seven|six|five|four|three|two|one)?\s*B\.C\.", lambda m: f"[slow]{m.group(0)}[/slow]", t)
    t = re.sub(r"(^|[.!?]\s+)([A-Z][a-z]+)\.(?=\s)", r"\1[slow]\2.[/slow]", t)   # a lone name as its own sentence
    t = re.sub(r"\bis ([A-Z][a-z]+)\.", r"is [slow]\1.[/slow] [pause=0.3]", t)     # 'His name is Pausanias.'
    t = re.sub(r"(?<=[.!?])\s+(?=[A-Z][^.!?]{0,28}[.!?](\s|$))", " [pause=0.25] ", t)  # breathe before a short sentence
    parts = t.rsplit('...', 1)
    if len(parts) == 2 and len(parts[1].split()) <= 6:                          # final short clause after an ellipsis
        t = parts[0] + '... [soft]' + parts[1].strip() + '[/soft]'
    t = t.replace('...', '[pause=0.45]')
    return t


TOK = re.compile(r"\[pause=([\d.]+)\]|\[(slow|soft|strong)\]|\[/(slow|soft|strong)\]")
MOD = {'slow': (0.86, 1.0), 'soft': (0.9, 0.72), 'strong': (0.92, 1.15)}


def segments(text):
    out, mode, pos = [], None, 0
    for m in TOK.finditer(text):
        chunk = text[pos:m.start()].strip()
        if chunk:
            out.append(('say', chunk, mode))
        if m.group(1):
            out.append(('pause', float(m.group(1)), None))
        elif m.group(2):
            mode = m.group(2)
        else:
            mode = None
        pos = m.end()
    if text[pos:].strip():
        out.append(('say', text[pos:].strip(), mode))
    return out


def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    return a[max(0, idx[0] - 240):idx[-1] + 480] if len(idx) else a


def synth(text, cast_key, mode):
    voice, speed, lang = voice_of(cast_key, mode)
    k, pieces = kokoro(), []
    for kind, val, m in segments(text):
        if kind == 'pause':
            pieces.append(np.zeros(int(val * SR)))
            continue
        sp, gain = MOD.get(m, (1.0, 1.0))
        a, sr = k.create(val, voice=voice, speed=speed * sp, lang=lang)
        pieces.append(trim(a) * gain)
        pieces.append(np.zeros(int(0.08 * SR)))
    a = np.concatenate(pieces) if pieces else np.zeros(SR)
    return a / max(1e-6, np.abs(a).max()) * 0.7


if __name__ == '__main__' and sys.argv[1:] == ['ab']:
    import soundfile as sf
    lines = {l['id']: l for l in json.load(open(f'{P}/data/script.json'))['lines']}
    gap, beep = np.zeros(int(.7 * SR)), 0.15 * np.sin(2 * np.pi * 880 * np.arange(int(.12 * SR)) / SR)
    out = []
    for lid in ('H01', 'L02', 'L09', 'L11'):
        ln = lines[lid]
        tagged = auto_tag(ln['text'])
        print(lid, '|', tagged)
        out += [synth(ln['text'], ln['cast'], ln['mode']), gap, beep, gap, synth(tagged, ln['cast'], ln['mode']), gap, gap]
    sf.write(f'{P}/public/audio/ab_tags.wav', np.concatenate(out), SR)
    print('wrote public/audio/ab_tags.wav')
