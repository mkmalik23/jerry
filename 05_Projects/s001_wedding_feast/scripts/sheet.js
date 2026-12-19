// Character sheet still: node scripts/sheet.js out.png
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), cast = JSON.parse(fs.readFileSync(path.join(root, 'data/cast.json')));
const names = Object.keys(cast), W = 1920, H = 1080, gy = 860, s = 4.1;
const poses = { cleopatra: ['hands_hips', 'smirk'], philip: ['standing', 'angry'], alexander: ['pointing', 'determined'], attalus: ['holding', 'smirk'], pausanias: ['arms_crossed', 'neutral'] };
const spec = { w: W, h: H, actors: names.map((n, i) => ({ ...cast[n], s, keys: [{ t: 0, x: 230 + i * 365, y: gy - 53 * s, pose: poses[n][0], expr: poses[n][1], face: i === 0 ? 1 : -1, item: n === 'attalus' ? 'cup' : undefined }] })) };
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: W, height: H } });
  await pg.setContent(`<html><body style="margin:0;background:radial-gradient(ellipse at 50% 35%,#3b3170,#151131 70%,#0a0818)"><div id="v" style="width:${W}px;height:${H}px"></div></body></html>`);
  for (const f of ['figures.js', 'puppet.js']) await pg.addScriptTag({ path: path.join(root, 'public/lib', f) });
  const labels = names.map((n, i) => `<div style="position:absolute;left:${230 + i * 365 - 160}px;width:320px;top:${gy + 40}px;text-align:center;font:700 26px Georgia;letter-spacing:3px;color:#e7b555">${cast[n].label}</div>`).join('');
  await pg.evaluate(([sp, l]) => { document.getElementById('v').innerHTML = PUPPET.svg(sp, 1.2) + l; }, [spec, labels]);
  await pg.screenshot({ path: process.argv[2] || 'qa/sheet.png' }); await b.close();
})();
