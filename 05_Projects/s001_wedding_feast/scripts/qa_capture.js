// qa_capture.js — drives index.html frame by frame in each QA mode and saves PNGs for qa_metrics.py.
// usage: NODE_PATH=$(npm root -g) node scripts/qa_capture.js [t0] [t1]
//   comp/ actors/ mask/ : 1 fps (t = k + .5)   heads/ : 2 fps   markers/ : 5 fps + markers.json (planted flags)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const P = path.resolve(__dirname, '..'), OUT = path.join(P, 'qa', 'cap');
(async () => {
  const D = JSON.parse(fs.readFileSync(path.join(P, 'data', 'shots.json')));
  const T0 = +(process.argv[2] || 0), T1 = +(process.argv[3] || D.total);
  const floor = fs.existsSync(path.join(P, 'data', 'qa_floor.json')) ? JSON.parse(fs.readFileSync(path.join(P, 'data', 'qa_floor.json'))) : { m: .5 };
  if (!process.env.MODES) fs.rmSync(OUT, { recursive: true, force: true });
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  if (process.env.RIM) await pg.addInitScript(r => { window.RIM = JSON.parse(r); }, process.env.RIM);   // rim tuning runs
  await pg.goto('file://' + path.join(P, 'index.html'));
  await pg.waitForFunction(() => window.__stageRender && document.fonts.status === 'loaded', null, { timeout: 120000 });
  const times = fps => { const r = []; for (let t = 1 / (2 * fps); t < D.total; t += 1 / fps) if (t >= T0 && t < T1) r.push(+t.toFixed(3)); return r; };
  const plan = [['comp', '', 1], ['actors', 'actors', 1], ['mask', 'mask', 1], ['heads', 'heads', 2], ['markers', 'markers', 5]];
  const only = (process.env.MODES || '').split(',').filter(Boolean);
  for (const [dir, mode, fps] of plan.filter(p => !only.length || only.includes(p[0]))) {
    fs.mkdirSync(path.join(OUT, dir), { recursive: true });
    await pg.evaluate(([m, f]) => { window.QA = m; window.QA_FLOOR = f; window.__qaLog = []; }, [mode, floor]);
    const ts = times(fps), idx = [];
    for (const t of ts) {
      await pg.evaluate(t => window.__stageRender(t), t);
      const f = `${dir}/${String(Math.round(t * 1000)).padStart(6, '0')}.png`;
      await pg.screenshot({ path: path.join(OUT, f) }); idx.push({ t, f });
    }
    const log = mode === 'markers' ? await pg.evaluate(() => window.__qaLog) : [];
    fs.writeFileSync(path.join(OUT, dir + '.json'), JSON.stringify({ frames: idx, log }));
    console.log(dir, ts.length, 'frames');
  }
  await b.close();
})();
