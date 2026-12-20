// qa_capture.js — drives index.html frame by frame in each QA mode and saves PNGs for qa_metrics.py.
// usage: NODE_PATH=$(npm root -g) node scripts/qa_capture.js [t0] [t1]
//   comp/ : 1 fps (t = k + .5) for the contact sheet and the pacing audit
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const P = path.resolve(__dirname, '..'), OUT = path.join(P, 'qa', 'cap');
(async () => {
  const D = JSON.parse(fs.readFileSync(path.join(P, 'data', 'shots.json')));
  const T0 = +(process.argv[2] || 0), T1 = +(process.argv[3] || D.total);
  if (!process.env.MODES) fs.rmSync(OUT, { recursive: true, force: true });
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await pg.goto('file://' + path.join(P, 'index.html'));
  await pg.waitForFunction(() => window.__stageRender && document.fonts.status === 'loaded', null, { timeout: 120000 });
  const times = fps => { const r = []; for (let t = 1 / (2 * fps); t < D.total; t += 1 / fps) if (t >= T0 && t < T1) r.push(+t.toFixed(3)); return r; };
  const plan = [['comp', '', 1]];
  const only = (process.env.MODES || '').split(',').filter(Boolean);
  for (const [dir, mode, fps] of plan.filter(p => !only.length || only.includes(p[0]))) {
    fs.mkdirSync(path.join(OUT, dir), { recursive: true });
    await pg.evaluate(m => { window.QA = m; }, mode);
    const ts = times(fps), idx = [];
    for (const t of ts) {
      await pg.evaluate(t => window.__stageRender(t), t);
      const f = `${dir}/${String(Math.round(t * 1000)).padStart(6, '0')}.png`;
      await pg.screenshot({ path: path.join(OUT, f) }); idx.push({ t, f });
    }
    fs.writeFileSync(path.join(OUT, dir + '.json'), JSON.stringify({ frames: idx }));
    console.log(dir, ts.length, 'frames');
  }
  await b.close();
})();
