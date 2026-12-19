// render_shot.js — renders one time range of index.html at 30 fps with the mix audio (test-shot step of the loop).
// usage: NODE_PATH=$(npm root -g) node scripts/render_shot.js <t0> <t1> <out.mp4>
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const P = path.resolve(__dirname, '..'), [t0, t1] = [+process.argv[2], +process.argv[3]], out = path.resolve(process.argv[4]);
(async () => {
  const tmp = path.join(P, 'qa', '_shot'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.goto('file://' + path.join(P, 'index.html'));
  await pg.waitForFunction(() => window.__stageRender && document.fonts.status === 'loaded', null, { timeout: 120000 });
  let n = 0; for (let t = t0; t < t1; t += 1 / 30) { await pg.evaluate(t => window.__stageRender(t), t); await pg.screenshot({ path: `${tmp}/${String(n++).padStart(5, '0')}.png` }); }
  await b.close();
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '30', '-i', `${tmp}/%05d.png`, '-ss', String(t0), '-t', String(t1 - t0), '-i', path.join(P, 'public', 'audio', 'mix.wav'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-vf', 'scale=720:1280', '-c:a', 'aac', '-b:a', '160k', '-shortest', out]);
  console.log('wrote', out, n, 'frames');
})();
