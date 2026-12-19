"""Mix S001 audio -> public/audio/mix.wav (48 kHz stereo), all free/procedural:
voice lines at their timeline starts (monologue gets a soft chamber echo), banquet room tone, a low drone that
drops out 0.8 s before the end card ("sudden silence before twists"), and a sub-boom on the card. Loudness -14 LUFS."""
import json, os, subprocess
P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
tl = json.load(open(f'{P}/data/timeline.json'))
T, E = tl['total'], tl['endCard']
inputs, filt, labels = [], [], []
for i, ln in enumerate(tl['lines']):
    inputs += ['-i', f'{P}/public/{ln["file"]}']
    fx = 'aecho=0.8:0.6:45|90:0.18|0.10,' if ln['mode'] == 'monologue' else ''
    ms = int(ln['start'] * 1000)
    filt.append(f'[{i}:a]aresample=48000,{fx}adelay={ms}|{ms},apad=whole_dur={T}[v{i}]'); labels.append(f'[v{i}]')
n = len(tl['lines'])
filt.append(f'anoisesrc=d={T}:c=brown:a=0.035:r=48000,lowpass=f=900,volume=0.5[room]')
cut = E - 0.8
filt.append(f'sine=f=55:d={T}:r=48000,volume=0.05,afade=t=in:d=3,afade=t=out:st={cut - 0.3}:d=0.3[drone]')
filt.append(f'sine=f=38:d=1.6:r=48000,afade=t=out:st=0.05:d=1.5,volume=0.9,adelay={int(E * 1000)}|{int(E * 1000)},apad=whole_dur={T}[boom]')
filt.append(''.join(labels) + f'[room][drone][boom]amix=inputs={n + 3}:normalize=0,pan=stereo|c0=c0|c1=c0,'
            f'loudnorm=I=-14:TP=-1.5:LRA=11,atrim=0:{T}[out]')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inputs, '-filter_complex', ';'.join(filt), '-map', '[out]',
                '-ar', '48000', f'{P}/public/audio/mix.wav'], check=True)
print('mix.wav', T, 's')
