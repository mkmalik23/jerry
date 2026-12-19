"""Write index.html: the HyperFrames edit of S001 from data/shots.json.
One canvas clip runs shortgl.js for the whole Short; the Blender hero move is a <video> clip; captions, name tags
and the end card are HTML driven by one paused GSAP timeline."""
import json, os, html
P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
D = json.load(open(f'{P}/data/shots.json'))
T, W, H = D['total'], D['width'], D['height']

clips, sets = [], []
for i, s in enumerate(D['shots']):
    if s['video']:
        clips.append(f'<video id="hero" class="clip full" src="public/{s["video"]}" muted playsinline '
                     f'data-start="{s["t0"]}" data-duration="{s["dur"]}" data-track-index="0"></video>')
    if s['tag']:
        clips.append(f'<div id="tag{i}" class="tag">{html.escape(s["tag"])}</div>')
        sets.append(f'tl.fromTo("#tag{i}",{{opacity:0,x:-30}},{{opacity:1,x:0,duration:0.35,ease:"power2.out"}},{s["t0"] + 0.25});'
                    f'tl.to("#tag{i}",{{opacity:0,duration:0.3}},{s["t0"] + min(s["dur"], 2.4) - 0.3});')
for i, c in enumerate(D['captions']):
    words = ''.join(f'<span id="w{i}_{j}">{html.escape(w["w"])}</span> ' for j, w in enumerate(c['words']))
    cls = 'cap mono' if c['mode'] == 'monologue' else 'cap dlg'
    clips.append(f'<div id="c{i}" class="{cls}">{words.strip()}</div>')
    sets.append(f'tl.set("#c{i}",{{opacity:1}},{c["s"]});tl.set("#c{i}",{{opacity:0}},{c["e"] + 0.05});')
    for j, w in enumerate(c['words']):
        sets.append(f'tl.set("#w{i}_{j}",{{className:"on"}},{w["s"]});')
e = D['endCard']
clips.append('<div id="end">' + ''.join(f'<div class="l{k}">{html.escape(x)}</div>' for k, x in enumerate(e['lines'])) + '</div>')
sets.append(f'tl.fromTo("#end",{{opacity:0,scale:1.06}},{{opacity:1,scale:1,duration:0.6,ease:"power3.out"}},{e["t0"]});')

page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width={W}, height={H}" />
<title>S001 The Wedding Feast — HyperFrames</title>
<script src="public/lib/gsap.min.js"></script>
<script src="public/lib/shortgl.js"></script>
<style>
{open(f'{P}/public/fonts/fonts.css').read()}
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  html, body {{ width: {W}px; height: {H}px; overflow: hidden; background: #000; }}
  #root {{ position: relative; width: 100%; height: 100%; overflow: hidden; background: #000; font-family: Inter, sans-serif; }}
  .full {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }}
  .tag {{ position: absolute; left: 70px; top: 300px; opacity: 0; padding: 14px 26px 14px 22px; border-left: 4px solid #D4AF37;
         background: linear-gradient(90deg, rgba(13,15,18,.85), rgba(13,15,18,0)); color: #EAE3D2; font: 600 34px/1.2 Cinzel, serif;
         letter-spacing: .08em; text-transform: uppercase; }}
  .cap {{ position: absolute; left: 60px; right: 60px; bottom: 420px; opacity: 0; text-align: center; font-size: 58px; line-height: 1.2;
         text-shadow: 0 3px 10px rgba(0,0,0,.9), 0 0 2px #000; }}
  .cap span {{ opacity: .55; transition: none; }}
  .cap span.on {{ opacity: 1; }}
  .cap.mono {{ color: #EAE3D2; font-style: italic; font-weight: 500; }}
  .cap.dlg {{ color: #fff; font-weight: 800; }}
  .cap.dlg span.on {{ color: #F3D77A; }}
  #end {{ position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: 0;
          color: #EAE3D2; text-align: center; gap: 26px; }}
  #end .l0 {{ font: 700 92px/1 Cinzel, serif; letter-spacing: .1em; color: #D4AF37; }}
  #end .l1 {{ font: 600 40px/1 Cinzel, serif; letter-spacing: .14em; }}
  #end .l2 {{ margin-top: 40px; font: 800 42px/1 Inter, sans-serif; padding: 18px 40px; border: 2px solid #D4AF37; border-radius: 60px; }}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{T}" data-width="{W}" data-height="{H}" data-fps="30">
  <canvas id="gl" class="clip full" width="{W}" height="{H}" data-start="0" data-duration="{T}" data-track-index="1"></canvas>
  {chr(10).join("  " + c for c in clips)}
  <audio id="mix" class="clip" src="public/{D["audio"]}" data-start="0" data-duration="{T}" data-volume="1" data-track-index="3"></audio>
  <div id="tex" style="display:none"></div>
</div>
<script>
  const DATA = {json.dumps(D)};
  const tl = gsap.timeline({{ paused: true }});
  const keys = ShortGL.imageKeys(DATA), imgs = {{}};
  keys.forEach(k => {{ const i = new Image(); i.src = 'public/' + k + '.png'; imgs[k] = i; document.getElementById('tex').appendChild(i); }});
  Promise.all(keys.map(k => imgs[k].decode())).then(() => {{
    const r = ShortGL(document.getElementById('gl'), DATA, imgs);
    const proxy = {{ t: 0 }};
    tl.to(proxy, {{ t: {T}, duration: {T}, ease: 'none', onUpdate: () => r.render(proxy.t) }}, 0);
    {chr(10).join("    " + s for s in sets)}
    r.render(0);
    window.__timelines = window.__timelines || {{}};
    window.__timelines["main"] = tl;
    tl.seek(0);
  }});
</script>
</body>
</html>
'''
open(f'{P}/index.html', 'w').write(page)
json.dump({'$schema': 'https://hyperframes.heygen.com/schema/hyperframes.json', 'paths': {'assets': 'public'}},
          open(f'{P}/hyperframes.json', 'w'), indent=2)
print('index.html', len(page) // 1024, 'KB')
