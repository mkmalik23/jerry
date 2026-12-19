// Expression range sheet (v3 style): node scripts/sheet_expr.js out.png
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), cast = JSON.parse(fs.readFileSync(path.join(root, 'data/cast.json')));
const W = 1920, H = 760, s = 6, CW = 274, CH = 340, EXP = ['neutral', 'smirk', 'happy', 'angry', 'surprised', 'worried', 'laughing'];
const rows = [['cleopatra', 'hands_hips'], ['philip', 'standing']];
const cells = [];
rows.forEach(([n, pose], r) => EXP.forEach((e, i) => cells.push({ r, i, e, spec: { w: CW, h: CH, actors: [{ ...cast[n], s, keys: [{ t: 0, x: CW / 2 - 8, y: 175 + 82 * s, pose, expr: e, face: 1 }], vis: i === 6 ? [[0, 'D']] : undefined }] } })));
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: W, height: H } });
  await pg.setContent(`<html><body style="margin:0;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,#3b3170,#151131 70%,#0a0818)"><div id="v" style="width:${W}px;height:${H}px;position:relative"></div></body></html>`);
  for (const f of ['figures.js', 'puppet.js']) await pg.addScriptTag({ path: path.join(root, 'public/lib', f) });
  await pg.evaluate(([cells, CW, CH]) => { document.getElementById('v').innerHTML = cells.map(c => `<div style="position:absolute;left:${c.i * CW}px;top:${30 + c.r * (CH + 40)}px;width:${CW}px;height:${CH}px;overflow:hidden">${PUPPET.svg(c.spec, 1.2)}</div><div style="position:absolute;left:${c.i * CW}px;width:${CW}px;top:${c.r * (CH + 40) + 4}px;text-align:center;font:700 22px Georgia;letter-spacing:2px;color:#e7b555">${c.e.toUpperCase()}</div>`).join(''); }, [cells, CW, CH]);
  await pg.screenshot({ path: process.argv[2] }); await b.close();
})();
