"""Synthesized sound for S001 Tier A ($0, all in code): voices + room tone + drone pad + fate-clock chime,
whooshes on cuts, cup hit, body thud, dagger sting, heartbeat under the bodyguard reveal, end gong.
Writes public/audio/mix.wav normalized to -14 LUFS / -1.5 dBTP.
"""
import json, os, subprocess, numpy as np, soundfile as sf

P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SR = 24000
D = json.load(open(f'{P}/data/shots.json')); tl = json.load(open(f'{P}/data/timeline.json'))
N = int(D['total'] * SR) + SR
rng = np.random.default_rng(7)
mix = np.zeros(N); bed = np.zeros(N)
tt = np.arange(N) / SR


def put(buf, sig, t, g=1.0):
    i = int(t * SR); j = min(N, i + len(sig)); buf[i:j] += g * sig[:j - i]


def env(n, a=0.005, r=None):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    if r: e *= np.exp(-np.arange(n) / (r * SR))
    return e


def lp(x, k):  # one-pole low-pass, k in (0,1]
    y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x):
        s += k * (v - s); y[i] = s
    return y


def reverb(x, secs=1.6, wet=0.25):
    n = int(secs * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (secs / 5 * SR)); ir /= np.abs(ir).sum() / 4
    y = np.convolve(x, ir)[:len(x)]
    return x + wet * y / (np.abs(y).max() + 1e-9) * np.abs(x).max()


# voices
for ln in tl['lines']:
    v, sr = sf.read(f'{P}/public/{ln["file"]}'); assert sr == SR, sr
    if ln['mode'] == 'monologue':
        v = reverb(v, 1.2, 0.18)
    put(mix, v, ln['start'], 1.0)

# drone pad: A1 + E2 + A2 with slow swell, ducked in the silent beat and under the end card
pad = sum(a * np.sin(2 * np.pi * f * tt + 0.3 * np.sin(2 * np.pi * 0.07 * tt * (k + 1))) for k, (f, a) in enumerate([(55, .5), (82.4, .3), (110, .2), (164.8, .08)]))
pad *= 0.55 + 0.45 * np.sin(2 * np.pi * tt / 9) ** 2
quiet = [s for s in D['shots'] if s.get('quiet')]
g = np.ones(N)
for s in quiet:
    g[(tt > s['t0'] - .15) & (tt < s['t1'])] = 0.0
g = np.convolve(g, np.ones(int(.12 * SR)) / int(.12 * SR), 'same')
bed += 0.06 * pad * g
# room tone + crowd murmur (band-limited noise) in the hall
noise = rng.standard_normal(N)
room = lp(np.cumsum(noise) * 0.002 - np.convolve(np.cumsum(noise) * 0.002, np.ones(2400) / 2400, 'same'), .2)
bed += 0.5 * room / np.abs(room).max() * 0.05 * g
mur = lp(noise, .08); mur = mur / np.abs(mur).max() * (0.6 + 0.4 * np.sin(2 * np.pi * 0.6 * tt) * np.sin(2 * np.pi * 0.23 * tt))
hall = ((tt > 12.5) & (tt < 24.6)) | ((tt > 52.5) & (tt < 55.6))
bed += 0.03 * mur * hall * g

# SFX
def whoosh(d=0.45):
    n = int(d * SR); x = rng.standard_normal(n); k = np.linspace(.02, .35, n) ** 1.5
    y = np.empty(n); s = 0
    for i in range(n):
        s += k[i] * (x[i] - s); y[i] = s
    return y * np.sin(np.pi * np.arange(n) / n) ** 2 / (np.abs(y).max() + 1e-9)


def chime():
    n = int(2.8 * SR); t = np.arange(n) / SR
    return sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / dcy) for f, a, dcy in [(1318.5, .5, .9), (1975.5, .3, .6), (2637, .18, .4), (659.3, .35, 1.4)]) * env(n)


def thud(f=60, d=0.5, click=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * (f * t + 40 * t * np.exp(-t * 20))) * np.exp(-t / .12)
    return body + click * rng.standard_normal(n) * np.exp(-t / .01)


def clink():
    n = int(.9 * SR); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * t) * np.exp(-t / .18) for f in (2380, 3510, 4720)) / 3 + .4 * rng.standard_normal(n) * np.exp(-t / .006)


def sting():
    n = int(2.5 * SR); t = np.arange(n) / SR
    hit = np.sin(2 * np.pi * 45 * t) * np.exp(-t / .5) + .5 * rng.standard_normal(n) * np.exp(-t / .05)
    scr = sum(np.sin(2 * np.pi * f * t * (1 + .02 * t)) for f in (622, 659, 698)) * np.exp(-t / .7) * .25
    return hit + scr


def gong():
    n = int(4 * SR); t = np.arange(n) / SR
    return sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / dcy) for f, a, dcy in [(98, .6, 2.5), (196.4, .3, 1.8), (294, .2, 1.2), (523, .08, .8)]) * env(n, .01)


fx = np.zeros(N)
MAKE = {'whoosh': lambda: whoosh(), 'whoosh_short': lambda: whoosh(.3), 'chime': chime, 'sting': sting, 'clink': clink,
        'thud': lambda: thud(55, .6, .5), 'gong': gong, 'heart': lambda: np.concatenate([thud(48, .22, 0), 0.65 * thud(44, .25, 0)])}
for e in D['sfx']:                      # every effect sits on a word time from the storyboard
    put(fx, MAKE[e['file']](), e['at'], e['volume'])

# music bed sits 24 dB under the voice and drops to near-silence 0.7 s before each twist
voiced = np.abs(mix) > 0.02
vr = np.sqrt(np.mean(mix[voiced] ** 2)) if voiced.any() else .1
twists = [e['at'] for e in D['sfx'] if e['file'] in ('sting', 'thud', 'clink', 'gong')]
duck = np.ones(N)
for tw in twists:
    duck[(tt > tw - .7) & (tt < tw + .1)] = .08
duck = np.convolve(duck, np.ones(int(.15 * SR)) / int(.15 * SR), 'same')
br = np.sqrt(np.mean(bed ** 2)) + 1e-9
bed = bed / br * vr * 10 ** (-24 / 20) * duck
out = mix + bed + fx
sf.write(f'{P}/public/audio/_premix.wav', out / np.abs(out).max() * .9, SR)
pre = f'{P}/public/audio/_premix.wav'
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', pre, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(m[m.rindex('{'):m.rindex('}') + 1])                                     # two-pass loudnorm
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', pre, '-af', af, '-ar', '48000', f'{P}/public/audio/mix.wav'], check=True)
os.remove(f'{P}/public/audio/_premix.wav')
print('mix.wav', round(len(out) / SR, 2), 's')
