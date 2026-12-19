"""Master-spec QA gate: one still at the midpoint of every storyboard shot -> qa_frames/<shot_id>.png + contact sheet."""
import json, os, glob, shutil, subprocess
P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
b = json.load(open(f'{P}/data/storyboard.json'))['shots']
mids = [round((s['start_ms'] + s['end_ms']) / 2000, 3) for s in b]
tmp = f'{P}/qa/_snap'; shutil.rmtree(tmp, ignore_errors=True)
subprocess.run(['npx', 'hyperframes', 'snapshot', '-o', tmp, '--at', ','.join(map(str, mids)), '--no-end', '--timeout', '120000', P], check=True, capture_output=True)
out = f'{P}/qa_frames'; os.makedirs(out, exist_ok=True)
frames = sorted(glob.glob(f'{tmp}/frame-*.png'))
for s, f in zip(b, frames):
    shutil.copy(f, f'{out}/{s["shot_id"]}.png')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-pattern_type', 'glob', '-i', f'{out}/S*.png', '-vf', 'scale=216:384,tile=7x3', '-frames:v', '1', f'{P}/qa/qa_sheet.png'], check=True)
print(len(frames), 'frames -> qa_frames/, sheet qa/qa_sheet.png')
