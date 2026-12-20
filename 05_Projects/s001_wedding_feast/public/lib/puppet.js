/* puppet.js v3 "thumbnail style" (2026-12-19): bold outlines, base + shadow + gloss shading, glossy almond eyes with heavy lids,
 * toothy mouths, cartoon fists, anime FX (anger vein, sweat drop, blush). v2 notes below still describe the rig.
 * puppet.js v2 — Secretive History characters for the figures rig (figures.js, MIT, cherifya/figures).
 * Follows brand/specs/miko_2_5d_master_spec.md §5: uniform dark outlines, flat fills, one cel shadow,
 * two-segment capsule limbs with round joints, round mitten hands that grip props, vertical-oval eyes,
 * 3-state mouths, 120 ms blinks every 3–5 s, tight 2 px rim light, desaturated crowd silhouettes.
 * Creator override: Cleopatra keeps a curvy hourglass torso and slit gown (other bodies follow the spec).
 * Every frame is a pure function of (spec, t).
 *
 * Actor fields: pup: { body:'f'|'m', curvy, hair:'bob'|'curls'|'short'|'grey'|'none', hairCol, beard:'full'|'point',
 *   beardCol, outfit:'gown'|'chiton'|'armor', cloth, trim, cloak, head:'diadem'|'wreath'|'helmet', scar:'right' }
 *   vis: [[t, Rhubarb shape], ...]   blur: px (depth of field)   shadow: true (background crowd)
 */
(function (root) {
  const _ = root.FIGURES._;
  const { actorState, hsh, nz, cl, f1 } = _;
  const OUT = '#1B1E2B', HEAD = '#F4F6FA', SHOE = '#3A322D', MOUTH = '#2A1E24', CROWD = '#2B3046';
  const GOLD = '#E7B555', HX = 20.5, HY = 19.2;
  const RIM = Object.assign({ mode: 'band', w: 2.0, soft: .4, op: .6, std: 2 }, root.RIM || {});   // rim light: glow width (screen px) and strength
  // Rhubarb shape -> 0 closed, 1 small oval, 2 wide oval
  const MSTATE = { X: 0, A: 0, B: 1, C: 1, F: 1, G: 1, H: 1, D: 2, E: 2 };

  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k], len = a => Math.hypot(a[0], a[1]) || 1e-6;
  const nrm = a => mul(a, 1 / len(a)), perp = a => [-a[1], a[0]];
  const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const P = q => `${f1(q[0])} ${f1(q[1])}`;
  function smooth(pts) { // closed Catmull-Rom
    const n = pts.length, g = i => pts[(i + n) % n];
    let d = `M ${P(pts[0])}`;
    for (let i = 0; i < n; i++) {
      const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      d += ` C ${P(add(p1, mul(sub(p2, p0), 1 / 6)))} ${P(sub(p2, mul(sub(p3, p1), 1 / 6)))} ${P(p2)}`;
    }
    return d + ' Z';
  }
  const lighter = (c, k = .5) => { if (!/^#[0-9a-f]{6}$/i.test(c)) return c; const n = parseInt(c.slice(1), 16); return '#' + [16, 8, 0].map(b => Math.round(((n >> b) & 255) + (255 - ((n >> b) & 255)) * k).toString(16).padStart(2, '0')).join(''); };
  const SHADE = '#C6C8E0', IRIS = '#3A2A22', TEETH = '#FFFFFF', TONGUE = '#E0707F';
  const darker = (c, k = .86) => { if (!/^#[0-9a-f]{6}$/i.test(c)) return c; const n = parseInt(c.slice(1), 16); return '#' + [16, 8, 0].map(b => Math.round(((n >> b) & 255) * k).toString(16).padStart(2, '0')).join(''); };
  // point on the head ellipse (angle a, 0 = facing direction, PI/2 = down), pushed out by o
  const onHead = (a, o = 0) => [(HX + o) * Math.cos(a), (HY + o) * Math.sin(a)];

  const PROF = {
    f: [[-.22, 9.5, 13.5], [0, 14, 17], [.2, 9.6, 10.6], [.38, 6.8, 7.4], [.55, 9.6, 8], [.68, 14.2, 8.8], [.8, 11.4, 9.4], [.9, 9.8, 9.8], [.97, 4.4, 4.6], [1.02, 3, 3]],
    mm: [[-.2, 10.5, 11], [0, 11, 11], [.35, 10, 10], [.6, 12.8, 11.6], [.82, 15.4, 13.8], [.93, 11.4, 10.4], [1.02, 3.4, 3.4]],   // v3: muscular V-taper
    m: [[-.2, 10.5, 11], [0, 11.5, 11.5], [.35, 10.5, 10.5], [.65, 11.5, 11], [.85, 12.5, 12.5], [.95, 9, 9], [1.02, 3.2, 3.2]],
  };

  function mouthState(vis, t) {
    if (!vis || !vis.length) return 0;
    let i = -1; while (i + 1 < vis.length && vis[i + 1][0] <= t) i++;
    return i < 0 ? 0 : (MSTATE[vis[i][1]] ?? 0);
  }
  function blinking(sd, t) { // one 120 ms blink every 3–5 s
    const n = Math.floor(t / 4);
    for (let k = n - 1; k <= n; k++) { const tb = k * 4 + 1.5 + hsh(sd + 3, k) * 1.0; if (t >= tb && t < tb + .12) return true; }
    return false;
  }
  const LK = 1.36;
  function stretch(p) {
    const TK = 1.22, AK = 1.12, dy = -(LK - 1) * 53;
    const neck = mul(p.neck, TK), sh = mul(p.sh, TK), head = add(neck, sub(p.head, p.neck));
    const arm = a => a.map(q => add(add(sh, mul(sub(q, p.sh), AK)), [0, dy]));
    return { neck: [neck[0], neck[1] + dy], sh: [sh[0], sh[1] + dy], head: [head[0], head[1] + dy],
      la: arm(p.la), ra: arm(p.ra), ll: p.ll.map(q => [q[0] * 1.08, q[1] * LK + dy]), rl: p.rl.map(q => [q[0] * 1.08, q[1] * LK + dy]), dy };
  }

  let UID = 0;
  function drawPuppet(ac, t, st, all, spec, ai = 0) {
    const { s, sc, fc, sq, bobY, hop, X, lag, sd } = st;
    if ((s.op ?? 1) <= .01) return '';
    const QA = spec.qa || '';
    if (QA && QA !== 'markers' && ac.shadow) return '';   // QA measures the rim-lit cast, not the crowd silhouettes
    const p = stretch(st.p), id = 'p' + (UID++);
    const pp = Object.assign({ body: 'm', hair: 'short', outfit: 'chiton', cloth: '#8a8f9e', trim: GOLD }, ac.pup || {});
    const crowd = !!ac.shadow, fem = pp.body === 'f', curvy = fem && pp.curvy;
    // stroke width in local units: 3 px on a normal full shot, a little heavier in close-ups
    const ow = (4.4 + Math.max(0, sc - 3.3) * .5) / sc;   // v3: bold thumbnail line
    const C = c => crowd ? CROWD : c, LINE = crowd ? CROWD : OUT;
    const SK = C(HEAD), CL = C(pp.cloth), TR = C(pp.trim);
    const shape = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" stroke="${LINE}" stroke-width="${f1(ow * 1000) / 1000}" stroke-linejoin="round" stroke-linecap="round"${extra}/>`;
    // capsule chain: outline pass then fill pass, so joints stay clean and round
    const chain = (pts, w, fill) => {
      const seg = (col, ww) => pts.slice(1).map((q, i) => `<line x1="${f1(pts[i][0])}" y1="${f1(pts[i][1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${col}" stroke-width="${f1(ww * 100) / 100}" stroke-linecap="round"/>`).join('');
      return seg(LINE, w + 2 * ow) + seg(fill, w);
    };
    const ln = (A, B, col, w, x = '') => `<line x1="${f1(A[0])}" y1="${f1(A[1])}" x2="${f1(B[0])}" y2="${f1(B[1])}" stroke="${col}" stroke-width="${f1(w * 100) / 100}" stroke-linecap="round"${x}/>`;
    const dot = (c, r, col) => `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r * 100) / 100}" fill="${col}"/>`;
    // shaded limb: outline, base, a shadow band on one side and a thin gloss streak on the other
    // muscle masses on a two-bone limb: k = 0 plain tube .. 1 heroic (shoulder cap, biceps, forearm / thigh, calf)
    const muscles = (pts, W, kind, k) => {
      if (!k) return [];
      const [a, b, c] = pts, d1 = sub(b, a), d2 = sub(c, b), L1 = len(d1), L2 = len(d2), n1 = perp(nrm(d1)), n2 = perp(nrm(d2));
      const r1 = Math.atan2(d1[1], d1[0]) * 57.2958, r2 = Math.atan2(d2[1], d2[0]) * 57.2958;
      if (kind === 'arm') return [
        { c: add(a, mul(nrm(d1), W(0) * .15)), rx: W(0) * (.5 + .38 * k), ry: W(0) * (.5 + .38 * k), r: 0 },
        { c: add(mix(a, b, .48), mul(n1, -W(0) * .14 * k)), rx: L1 * .36, ry: W(0) * (.5 + .36 * k), r: r1, gloss: 1 },
        { c: add(mix(b, c, .3), mul(n2, W(1) * .08 * k)), rx: L2 * .32, ry: W(1) * (.5 + .26 * k), r: r2 }];
      return [
        { c: add(mix(a, b, .42), mul(n1, -W(0) * .06 * k)), rx: L1 * .4, ry: W(0) * (.5 + .24 * k), r: r1, gloss: 1 },
        { c: add(mix(b, c, .32), mul(n2, W(1) * .16 * k)), rx: L2 * .3, ry: W(1) * (.5 + .32 * k), r: r2 }];
    };
    const ell = (m, col, grow = 0, x = '') => `<ellipse cx="${f1(m.c[0])}" cy="${f1(m.c[1])}" rx="${f1((m.rx + grow) * 100) / 100}" ry="${f1((m.ry + grow) * 100) / 100}" transform="rotate(${f1(m.r)} ${f1(m.c[0])} ${f1(m.c[1])})" fill="${col}"${x}/>`;
    const limb = (pts, ws, fill, shade, kind = '', k = 0) => {
      const W = i => Array.isArray(ws) ? ws[i] : ws, M = muscles(pts, W, kind, k);
      const seg = (col, f, off = 0, a0 = 0, a1 = 1, x = '') => pts.slice(1).map((q, i) => { const p0 = pts[i], n = mul(perp(nrm(sub(q, p0))), off * W(i)); return ln(add(mix(p0, q, a0), n), add(mix(p0, q, a1), n), col, f(W(i)), x); }).join('');
      let r = seg(LINE, w => w + 2 * ow) + M.map(m => ell(m, LINE, ow)).join('') + seg(fill, w => w) + M.map(m => ell(m, fill)).join('');
      if (!crowd && M.length) r += M.filter(m => m.gloss).map(m => ell({ ...m, c: add(m.c, mul(perp([Math.cos(m.r / 57.2958), Math.sin(m.r / 57.2958)]), m.ry * .35)), rx: m.rx * .5, ry: m.ry * .22 }, '#FFFFFF', 0, ' opacity=".5"')).join('') +
        M.filter(m => m.gloss).map(m => { const e = [Math.cos(m.r / 57.2958), Math.sin(m.r / 57.2958)], q = add(m.c, mul(perp(e), -m.ry * .55)); return ln(add(q, mul(e, -m.rx * .55)), add(q, mul(e, m.rx * .45)), shade || darker(fill, .8), m.ry * .28, ' opacity=".9"'); }).join('');
      if (!crowd) r += seg(shade || darker(fill, .8), w => w * .4, .25) + seg('#FFFFFF', w => w * .14, -.25, .22, .7, ' opacity=".55"');
      return r;
    };
    // cartoon fist: palm + three knuckles + thumb, pointing along the forearm
    const glove = (h, from, r = 4.7) => {
      if (crowd) return dot(h, r + ow, LINE) + dot(h, r, SK);
      const d = nrm(sub(h, from)), n = perp(d), bits = [[h, r], ...[-.62, 0, .62].map(a => [add(h, add(mul(d, r * .92 * Math.cos(a)), mul(n, r * .92 * Math.sin(a)))), r * .44]), [add(h, add(mul(d, -r * .1), mul(n, -r * .98))), r * .42]];
      return bits.map(([c, rr]) => dot(c, rr + ow, LINE)).join('') + bits.map(([c, rr]) => dot(c, rr, SK)).join('') + dot(add(h, add(mul(d, r * .25), mul(n, r * .3))), r * .55, SHADE) + dot(add(h, add(mul(d, -r * .35), mul(n, -r * .2))), r * .28, '#FFFFFF');
    };
    const mitten = (h, from) => glove(h, from || add(h, [0, -6]));
    const shoe = ft => chain([add(ft, [-1.8, -.6]), add(ft, [5.6, .8])], 5, C(SHOE)) + (crowd ? '' : ln(add(ft, [-.5, -1.6]), add(ft, [3.5, -1]), '#FFFFFF', .9, ' opacity=".35"'));
    const HIP = [0, p.dy], neck = sub(p.neck, HIP), u = nrm(neck), v = perp(u), L = len(neck);
    const at = (a, off) => add(add(mul(u, a * L), mul(v, off)), HIP);
    const torso = prof => smooth([...prof.map(([a, f]) => at(a, f)), ...prof.slice().reverse().map(([a, , b]) => at(a, -b))]);
    const clip = (cid, d) => `<clipPath id="${cid}"><path d="${d}"/></clipPath>`;
    const AW = fem ? [5.6, 4.8] : [7.4, 6.2], LW = fem ? (curvy ? [9.4, 5.8] : [7.6, 5.8]) : [8.2, 7];   // v3: fuller limbs (upper, lower)
    const MK = pp.muscle ?? (fem ? 0 : 1), LK2 = fem ? .6 : MK;   // muscle strength: arms, legs
    let g = '', defs = '';

    // cloak (behind everything)
    if (pp.cloak) {
      const top = add(p.sh, mul(v, -8)), hemY = Math.max(p.ll[1][1], p.rl[1][1]) - 8;
      g += shape(smooth([add(p.sh, mul(v, 4)), top, [-20 - lag, p.dy + 10], [-22 - lag * 1.3 + 2 * nz(sd + 7, t * .7), hemY], [4 - lag * .5, hemY + 2], [6, p.dy + 8]]), C(pp.cloak));
    }
    // far arm and far leg
    const shF = add(p.sh, mul(v, 3)), shB = add(p.sh, mul(v, -4));
    g += limb([shB, p.la[0], p.la[1]], AW, C(darker(HEAD, .92)), SHADE, 'arm', MK) + mitten(p.la[1], p.la[0]);
    const legTop = off => [off, p.dy + 2];
    if (pp.outfit !== 'gown') g += limb([legTop(-4), p.ll[0], p.ll[1]], LW, C(darker(HEAD, .95)), SHADE, 'leg', LK2) + shoe(p.ll[1]);
    // skirt / tunic with one cel-shadow edge
    const celEdge = (cid, d, fill) => {
      defs += clip(cid, d);
      return `<path d="${d}" fill="${fill}"/>` +
        `<g clip-path="url(#${cid})"><rect x="-80" y="-200" width="${f1(72 + lag * .3)}" height="400" fill="${darker(fill, .8)}" transform="rotate(8)"/>` +
        `<rect x="${f1(5 - lag * .2)}" y="-200" width="2.4" height="400" fill="${lighter(fill, .45)}" opacity=".7" transform="rotate(8)"/></g>` +
        `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="${f1(ow * 1000) / 1000}" stroke-linejoin="round"/>`;
    };
    let slit = null;
    if (pp.outfit === 'gown') {
      const sl = mix(legTop(4), p.rl[0], .45), fyy = Math.max(p.ll[1][1], p.rl[1][1]) + 3;
      slit = [sl, [p.rl[1][0] - 5, fyy], [p.rl[1][0] + 9, fyy]];
      g += limb([legTop(4), p.rl[0], p.rl[1]], LW, SK, SHADE, 'leg', LK2) + shoe(p.rl[1]);
    }
    if (pp.outfit === 'gown') {
      const fy = Math.max(p.ll[1][1], p.rl[1][1]), xs = [p.ll[1][0], p.rl[1][0]], x0 = Math.min(...xs) - 7 - lag * .5, x1 = Math.max(...xs) + 6;
      const kn = mix(p.ll[0], p.rl[0], .5), kb = Math.min(p.ll[0][0], p.rl[0][0]), kf = Math.max(p.ll[0][0], p.rl[0][0]);
      const hw = curvy ? [15, 12.5] : [12, 11];
      const d = smooth([at(.12, -9.5), at(-.08, -hw[0]), [kb - 6, kn[1] - 4], [x0, fy - 6], [x0 - 4, fy + 1], [(x0 + x1) / 2, fy + 2.5], [x1 + 3, fy + 1], [x1 - 1, fy - 6], [kf + 5, kn[1] - 4], at(-.08, hw[1]), at(.12, 9)]);
      defs += `<mask id="${id}sl" maskUnits="userSpaceOnUse" x="-200" y="-300" width="400" height="600"><rect x="-200" y="-300" width="400" height="600" fill="#fff"/><path d="M ${slit.map(P).join(' L ')} Z" fill="#000"/></mask>`;
      g += `<g mask="url(#${id}sl)">${crowd ? shape(d, CL) : celEdge(id + 'k', d, CL)}</g>`;
      if (!crowd) g += `<path d="M ${P(slit[1])} L ${P(slit[0])} L ${P(slit[2])}" stroke="${OUT}" stroke-width="${f1(ow * 1000) / 1000}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
    // near leg (tunics; a gown's leg was drawn behind it above)
    if (pp.outfit === 'gown') { /* drawn behind the gown */ } else g += limb([legTop(4), p.rl[0], p.rl[1]], LW, SK, SHADE, 'leg', LK2) + shoe(p.rl[1]);
    if (pp.outfit === 'chiton' || pp.outfit === 'armor' || pp.outfit === 'exomis') {
      const hy = Math.max(p.ll[0][1], p.rl[0][1]) - 4, a = Math.min(p.ll[0][0], p.rl[0][0]) - 8 - lag * .4, b = Math.max(p.ll[0][0], p.rl[0][0]) + 8;
      const d = smooth([at(.2, -12), [a, hy], [(a + b) / 2, hy + 2], [b, hy], at(.2, 12)]);
      const fill = pp.outfit === 'armor' ? C('#D9CFB8') : CL;
      g += crowd ? shape(d, fill) : celEdge(id + 'k', d, fill);
      if (pp.outfit === 'armor' && !crowd) g += [-6, -1, 4, 9].map(x => `<line x1="${x}" y1="${f1(at(.2, 0)[1] + 4)}" x2="${f1(x + 1)}" y2="${f1(hy)}" stroke="${OUT}" stroke-width="${f1(ow * 600) / 1000}"/>`).join('');
    }
    // neck: short narrow cylinder, cel shadow under the chin
    g += chain([at(.95, 0), sub(p.head, [0, -12])], 5.6, SK);
    if (!crowd) g += `<line x1="${f1(at(.97, 0)[0])}" y1="${f1(p.head[1] + 12.5)}" x2="${f1(at(.97, 0)[0])}" y2="${f1(p.head[1] + 15)}" stroke="${darker(HEAD, .85)}" stroke-width="5.4" stroke-linecap="round"/>`;
    // torso
    if (pp.outfit === 'gown') {
      g += shape(torso(curvy ? PROF.f : PROF.m.map(([a, f, b]) => [a, f * .9, b * .9])), SK);
      const bod = (curvy ? PROF.f : PROF.m.map(([a, f, b]) => [a, f * .9, b * .9])).filter(([a]) => a <= .72).concat([[.75, curvy ? 12.2 : 10, curvy ? 9.6 : 10]]);
      g += crowd ? shape(torso(bod), CL) : celEdge(id + 'b', torso(bod), CL);
      if (!crowd) {
        const c0 = at(.96, 0);
        g += [[8, '#3FB6A8'], [5.6, GOLD], [3.4, '#C0453B']].map(([r, col]) => `<path d="M ${P(add(c0, [-r - 3, 1]))} Q ${P(add(c0, [1, r * 1.5 + 2]))} ${P(add(c0, [r + 4, 1]))}" stroke="${OUT}" stroke-width="${f1(2.4 + 2 * ow)}" fill="none" stroke-linecap="round"/><path d="M ${P(add(c0, [-r - 3, 1]))} Q ${P(add(c0, [1, r * 1.5 + 2]))} ${P(add(c0, [r + 4, 1]))}" stroke="${col}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('');
        g += shape(`M ${P(at(.36, 8))} L ${P(at(.36, -8.5))} L ${P(at(.40, -8.2))} L ${P(at(.40, 7.6))} Z`, TR);
      }
    } else if (pp.outfit === 'exomis') {   // one-shoulder tunic: front shoulder, arm and half the chest bare
      const d = torso(PROF.mm);
      g += crowd ? shape(d, SK) : celEdge(id + 'b', d, SK);
      if (!crowd) {   // pecs, abs, navel
        const sd = (A, B, Cc, w = .9) => `<path d="M ${P(A)} Q ${P(B)} ${P(Cc)}" stroke="${SHADE}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
        g += sd(at(.8, -1), at(.66, 4), at(.72, 12.5), 1.2) + sd(at(.6, 3), at(.58, 6.5), at(.6, 10)) + sd(at(.5, 3.2), at(.48, 6.5), at(.5, 9.8)) + sd(at(.6, 6.6), at(.52, 6.4), at(.42, 6.6), .8);
        g += `<ellipse cx="${f1(at(.38, 6.5)[0])}" cy="${f1(at(.38, 6.5)[1])}" rx=".7" ry="1" fill="${SHADE}"/>` + `<ellipse cx="${f1(at(.74, 6)[0])}" cy="${f1(at(.74, 6)[1])}" rx="3.2" ry="1.4" fill="#FFFFFF" opacity=".5"/>`;
      }
      const cloth = `M ${[at(1.12, -16), at(1.04, -8), at(.7, -1), at(.42, 6), at(.3, 17), at(-.3, 17), at(-.3, -16)].map(P).join(' L ')} Z`;   // bare from the front shoulder down to the belt
      defs += clip(id + 'tx', d);
      g += `<g clip-path="url(#${id}tx)">${crowd ? `<path d="${cloth}" fill="${CL}"/>` : celEdge(id + 'x', cloth, CL)}</g>` + shape(d, 'none');
      if (!crowd) g += shape(`M ${P(at(.3, 12))} L ${P(at(.3, -12))} L ${P(at(.34, -12))} L ${P(at(.34, 12))} Z`, TR) + `<circle cx="${f1(at(1.0, -4)[0])}" cy="${f1(at(1.0, -4)[1])}" r="1.8" fill="${GOLD}" stroke="${OUT}" stroke-width="${f1(ow * 1000) / 1000}"/>`;
    } else {
      const prof = PROF.m;
      const d = torso(prof);
      if (pp.outfit === 'armor') g += crowd ? shape(d, C('#9C7442')) : celEdge(id + 'b', d, C('#9C7442'));
      else {
        g += crowd ? shape(d, CL) : celEdge(id + 'b', d, CL);
        if (!crowd) g += shape(`M ${P(at(.3, 11))} L ${P(at(.3, -11))} L ${P(at(.34, -11))} L ${P(at(.34, 11))} Z`, TR);
      }
    }
    // near arm: arm, then prop, then mitten on top so the hand grips it
    g += limb([shF, p.ra[0], p.ra[1]], AW, SK, SHADE, 'arm', MK);
    if (fem && !crowd) {
      const b1 = mix(shF, p.ra[0], .55), d1 = perp(nrm(sub(p.ra[0], shF)));
      g += chain([add(b1, mul(d1, 3.6)), add(b1, mul(d1, -3.6))], 1.8, GOLD);
    }
    if (!crowd && s.item) g += prop(s.item, p.ra[1], (s.irot || 0) - lag * 1.5, ow);
    g += mitten(p.ra[1], p.ra[0]);

    // head
    const H = p.head;
    let gx = 1, gy = 0; const others = all.filter(o => o !== st && (o.s.op ?? 1) > .3);
    if (others.length) { const o = others.reduce((m, q) => Math.abs(q.s.x - s.x) < Math.abs(m.s.x - s.x) ? q : m); gx = 1.2 * cl((o.s.x - s.x) * Math.sign(fc || 1) / 120, -1, 1); }
    if (s.gaze) { gx = s.gaze[0]; gy = s.gaze[1]; }
    const tilt = f1(nz(sd + 41, t * .4) * 3 + (X.name === 'sad' ? 6 : 0) + (s.tilt || 0));
    let hd = hairBack(pp, ow, C, LINE);
    if (crowd) hd += `<ellipse rx="${HX}" ry="${HY}" fill="${SK}" stroke="${LINE}" stroke-width="${f1(ow * 1000) / 1000}"/>`;
    else {   // v3: shaded ball (shadow crescent low-back, gloss top-front), bold outline on top
      defs += clip(id + 'h', `M ${-HX} 0 A ${HX} ${HY} 0 1 0 ${HX} 0 A ${HX} ${HY} 0 1 0 ${-HX} 0 Z`);
      hd += `<ellipse rx="${HX}" ry="${HY}" fill="${SHADE}"/><g clip-path="url(#${id}h)"><ellipse cx="2.6" cy="-2.4" rx="${HX * .97}" ry="${HY * .95}" fill="${SK}"/></g>` +
        `<ellipse cx="-5.5" cy="-11.5" rx="5.2" ry="2.5" fill="#FFFFFF" opacity=".9" transform="rotate(-22 -5.5 -11.5)"/>` +
        `<ellipse rx="${HX}" ry="${HY}" fill="none" stroke="${LINE}" stroke-width="${f1(ow * 1000) / 1000}"/>`;
      hd += face(pp, X.name, gx, gy, blinking(sd, t), mouthState(ac.vis, t), ow, id, (cid, d) => { defs += clip(cid, d); });
    }
    hd += hairFront(pp, ow, C, LINE);
    const sy = 1 + .04 * sq, sx = 1 - .03 * sq, Y = s.y + bobY - hop * sc;
    // the head is a rigid oval: undo squash and the turn's x-scale on it (QA head aspect 1.02-1.12)
    const hk = `scale(${f1(1000 / (Math.max(.14, Math.abs(fc)) * sx)) / 1000} ${f1(1000 / sy) / 1000})`;
    g += `<g transform="translate(${P(H)}) ${hk} rotate(${tilt})">${hd}</g>`;
    if (QA === 'heads') g = `<g transform="translate(${P(H)}) ${hk} rotate(${tilt})"><ellipse rx="${HX}" ry="${HY}" fill="#FF00FF" stroke="#FF00FF" stroke-width="${f1(ow * 1000) / 1000}"/></g>`;
    if (QA === 'markers') {   // QA foot dots: green channel code per actor/foot, drawn in the actor's own transform
      g = [p.ll[1], p.rl[1]].map((q, f) => `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(6 / sc * 100) / 100}" fill="rgb(0,${250 - 20 * (ai * 2 + f)},0)"/>`).join('');
      return `<g transform="translate(${f1(s.x)} ${f1(Y + 53 * sc)}) scale(${f1(fc * sc * sx * 1000) / 1000} ${f1(sc * sy * 1000) / 1000}) translate(0 -53)">${g}</g>`;
    }
    const flt = QA === 'heads' || QA === 'mask' ? 'none' : crowd ? `url(#${id}f)` : (ac.blur ? `url(#${id}f)` : `url(#${id}r)`);
    defs += crowd || ac.blur ? `<filter id="${id}f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f1((ac.blur || 2) / sc * 100) / 100}"/></filter>`
      : RIM.mode === 'glow' ? `<filter id="${id}r" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="0" stdDeviation="${f1(RIM.std / sc * 100) / 100}" flood-color="rgb(244,180,41)" flood-opacity="${RIM.op}"/></filter>`
      // rim light as a crisp gold band hugging the outline: bright 1-3 px out, gone by 4 px (QA rim >= 1.2x, bleed <= 4 px)
      : `<filter id="${id}r" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="${f1(RIM.w / sc * 1000) / 1000}" result="d"/><feGaussianBlur in="d" stdDeviation="${f1(RIM.soft / sc * 1000) / 1000}" result="b"/><feFlood flood-color="rgb(244,180,41)" flood-opacity="${RIM.op}"/><feComposite in2="b" operator="in" result="rim"/><feMerge><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
    const op = (s.op ?? 1) * (crowd ? .72 : 1);
    return `<defs>${defs}</defs><g transform="translate(${f1(s.x)} ${f1(Y + 53 * sc)}) scale(${f1(fc * sc * sx * 1000) / 1000} ${f1(sc * sy * 1000) / 1000}) translate(0 -53)" opacity="${f1(op * 100) / 100}" filter="${flt}">${g}</g>`;
  }

  function prop(item, h, rot, ow) {
    const o = f1(ow * 1000) / 1000, gr = b => `<g transform="translate(${P(h)}) rotate(${f1(rot)})">${b}</g>`;
    if (item === 'cup' || item === 'goblet') return gr(`<path d="M -5 -12 L 5 -12 Q 5 -3 0 -2 Q -5 -3 -5 -12 Z" fill="${GOLD}" stroke="${OUT}" stroke-width="${o}" stroke-linejoin="round"/><rect x="-1" y="-2.5" width="2" height="6" fill="${GOLD}" stroke="${OUT}" stroke-width="${o}"/><rect x="-3.5" y="3" width="7" height="1.8" rx=".9" fill="${GOLD}" stroke="${OUT}" stroke-width="${o}"/>`);
    if (item === 'sword') return gr(`<path d="M -1.6 -2 L -1.6 -40 L 0 -44 L 1.6 -40 L 1.6 -2 Z" fill="#D5DBE0" stroke="${OUT}" stroke-width="${o}" stroke-linejoin="round"/><rect x="-6" y="-3.5" width="12" height="2.6" rx="1" fill="${GOLD}" stroke="${OUT}" stroke-width="${o}"/><rect x="-1.4" y="-1" width="2.8" height="6" fill="#5A4030" stroke="${OUT}" stroke-width="${o}"/>`);
    if (item === 'dagger') return gr(`<path d="M -1.6 -2 L 0 -19 L 1.6 -2 Z" fill="#E1E7EA" stroke="${OUT}" stroke-width="${o}" stroke-linejoin="round"/><rect x="-4" y="-3" width="8" height="2" rx="1" fill="${GOLD}" stroke="${OUT}" stroke-width="${o}"/><rect x="-1.2" y="-1" width="2.4" height="5" fill="#5A4030" stroke="${OUT}" stroke-width="${o}"/>`);
    return '';
  }

  function face(pp, e, gx, gy, blink, ms, ow, id, addClip) {
    const fem = pp.body === 'f', EX = [-6.6, 9.4], ey = 1.6, iris = pp.eye || IRIS;
    let g = '';
    const sk = (d, w, col = OUT, x = '') => `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
    // lid: how far the upper lid drops (0 wide open .. 1 shut); slant: inner corner down (+) or up (-)
    const [lid, slant] = { neutral: [.22, 0], happy: [.3, -.3], smirk: [.5, .1], sad: [.4, -.7], worried: [.18, -.8], angry: [.42, 1], determined: [.42, .6], surprised: [0, -.2] }[e] || [.22, 0];
    const inner = x => (x < 2 ? 1 : -1);   // which way the nose side is
    // brows: thick tapered wedges, 80% of the emotion
    const bt = { angry: [3.4, -1.6], worried: [-2.6, 1.6], sad: [-2.4, 1.4], surprised: [-2.4, -2.4], determined: [1.8, -.6], smirk: [-.3, -1.6], laughing: [-1.2, -1.2], happy: [-.8, -.8] }[e] || [0, 0];
    EX.forEach((x, k) => {
      const s0 = inner(x), rx = (e === 'surprised' ? 5.6 : 5.1) * (k ? 1 : .84), by = ey - 8.6;
      const pi = [x + s0 * rx * .95, by + bt[0] * .5], po = [x - s0 * rx * 1.15, by + bt[1] * .5], mid = [x, by - 1.4 + (bt[0] + bt[1]) * .2];
      g += `<path d="M ${P(pi)} Q ${P(add(mid, [0, -1]))} ${P(po)} Q ${P(add(mid, [0, .9]))} ${P(add(pi, [0, 2]))} Z" fill="${OUT}" stroke="${OUT}" stroke-width=".5" stroke-linejoin="round"/>`;
    });
    EX.forEach((x, k) => {
      const s0 = inner(x), rx = (e === 'surprised' ? 5.6 : 5.1) * (k ? 1 : .84), ry = e === 'surprised' ? 5.4 : 4.5, cy = ey;
      if (pp.scar === 'right' && k === 1) {   // Philip lost his right eye at Methone, 354 BC
        g += sk(`M ${P([x - rx, cy])} Q ${P([x, cy + 1.6])} ${P([x + rx, cy])}`, 1.6);
        g += sk(`M ${P([x - 1.6, cy - 7.5])} L ${P([x + 2, cy + 5])}`, 1.4, '#A8655C');
        return;
      }
      if (blink || e === 'sleep') { g += sk(`M ${P([x - rx, cy])} Q ${P([x, cy + 1.8])} ${P([x + rx, cy])}`, 1.7); return; }
      if (e === 'laughing') { g += sk(`M ${P([x - rx, cy + .8])} Q ${P([x, cy - 3.2])} ${P([x + rx, cy + .8])}`, 1.8); return; }   // ^ ^ eyes
      const top = cy - ry * 1.25, bot = cy + ry * 1.1, eye = `M ${P([x - rx, cy])} Q ${P([x, top])} ${P([x + rx, cy])} Q ${P([x, bot])} ${P([x - rx, cy])} Z`;
      const cid = `${id}e${k}`; addClip(cid, eye);
      const ix = x + gx * 1.4, iy = cy + gy * 1 + .4, ir = ry * .74;
      // lid line: from the inner to the outer corner, lowered by lid and tilted by slant
      const yi = cy - ry * .2 + slant * ry * .55, yo = cy - ry * .2 - slant * ry * .15, cl0 = top + lid * ry * 2.3;
      const xi = x + s0 * rx, xo = x - s0 * rx;
      g += `<path d="${eye}" fill="#FFFFFF"/><g clip-path="url(#${cid})">` +
        `<circle cx="${f1(ix)}" cy="${f1(iy)}" r="${f1(ir)}" fill="${iris}"/><circle cx="${f1(ix)}" cy="${f1(iy + ir * .15)}" r="${f1(ir * .52)}" fill="${OUT}"/>` +
        `<circle cx="${f1(ix - ir * .38)}" cy="${f1(iy - ir * .4)}" r="${f1(ir * .32)}" fill="#FFFFFF"/><circle cx="${f1(ix + ir * .4)}" cy="${f1(iy + ir * .35)}" r="${f1(ir * .14)}" fill="#FFFFFF"/>` +
        `<path d="M ${P([xi, yi])} Q ${P([x, cl0])} ${P([xo, yo])} L ${P([xo, top - 6])} L ${P([xi, top - 6])} Z" fill="${HEAD}"/></g>`;
      g += sk(`M ${P([xi, yi])} Q ${P([x, cl0])} ${P([xo, yo])}`, 1.8) + sk(`M ${P([x - rx * .8, cy + ry * .35])} Q ${P([x, bot - ry * .3])} ${P([x + rx * .8, cy + ry * .35])}`, .7);
      if (fem || pp.head === 'diadem') {   // lash flick at the outer corner (kohl wing for Cleopatra)
        const w = pp.head === 'diadem' ? 2.6 : 1.6;
        g += sk(`M ${P([xo, yo])} l ${f1(-s0 * w)} ${f1(-w * .7)}`, 1.5);
      }
    });
    // mouth
    const mx = 2.4, my = 11.4;
    const shout = ms > 0 || e === 'surprised' || e === 'laughing';
    if (shout) {
      const big = ms === 2 || e === 'laughing' || e === 'surprised', w = big ? 5.4 : 4, h = big ? 5.2 : 3;
      const d = `M ${P([mx - w, my])} Q ${P([mx, my - 1.4])} ${P([mx + w, my])} Q ${P([mx + w * .75, my + h])} ${P([mx, my + h])} Q ${P([mx - w * .75, my + h])} ${P([mx - w, my])} Z`;
      const cid = `${id}m`; addClip(cid, d);
      g += `<path d="${d}" fill="${MOUTH}"/><g clip-path="url(#${cid})"><rect x="${mx - w}" y="${my - 2}" width="${2 * w}" height="${f1(1.4 + h * .22)}" fill="${TEETH}"/>` +
        `<ellipse cx="${mx + .6}" cy="${f1(my + h + .4)}" rx="${f1(w * .6)}" ry="${f1(h * .42)}" fill="${TONGUE}"/></g>` + `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="1.1" stroke-linejoin="round"/>`;
    } else if (e === 'angry' || e === 'determined' && pp.beard) {   // gritted teeth
      const w = 4.4, h = 2.6;
      g += `<rect x="${mx - w}" y="${my - h / 2}" width="${2 * w}" height="${h}" rx="1.3" fill="${TEETH}" stroke="${OUT}" stroke-width="1.1"/>` +
        sk(`M ${mx - w + .4} ${my} L ${mx + w - .4} ${my}`, .6) + [-2.2, 0, 2.2].map(dx => sk(`M ${mx + dx} ${my - h / 2} L ${mx + dx} ${my + h / 2}`, .55)).join('');
    } else if (e === 'smirk') {
      g += sk(`M ${P([mx - 3, my + .4])} Q ${P([mx, my + 1.6])} ${P([mx + 3.4, my - 1.2])}`, 1.3) + sk(`M ${P([mx + 3.1, my - 1.9])} l .9 .9`, .9);
    } else {
      const c = { happy: -2.6, sad: 1.8, worried: 1, determined: .4 }[e] ?? -.6;
      g += sk(`M ${P([mx - 3, my])} Q ${P([mx, my - c * 1.2])} ${P([mx + 3, my])}`, 1.3);
    }
    // anime FX
    if (fem) [EX[0], EX[1]].forEach((x, k) => { g += `<ellipse cx="${f1(x - (k ? -1 : 1))}" cy="${f1(ey + 6.6)}" rx="${k ? 3 : 2.4}" ry="1.2" fill="#F08AA2" opacity=".5"/>`; });
    if (e === 'angry') {   // anger vein
      const c0 = [15.2, -1.5];
      g += [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => sk(`M ${P(add(c0, [a * .8, b * 2.8]))} Q ${P(add(c0, [a * .7, b * .7]))} ${P(add(c0, [a * 2.8, b * .8]))}`, 1.3, '#E0303A')).join('');
    }
    if (e === 'worried' || e === 'surprised' || e === 'sad') {   // sweat drop
      const c0 = [19.5, 2];
      g += `<path d="M ${P(add(c0, [0, -5]))} Q ${P(add(c0, [3, 0]))} ${P(add(c0, [0, 2.6]))} Q ${P(add(c0, [-3, 0]))} ${P(add(c0, [0, -5]))} Z" fill="#9FD8F5" stroke="${OUT}" stroke-width=".8"/>` +
        `<ellipse cx="${f1(c0[0] - .8)}" cy="${f1(c0[1] + .2)}" rx=".6" ry="1.1" fill="#FFFFFF"/>`;
    }
    return g;
  }

  // hair and headwear hug the head ellipse: every edge that meets the head is built from onHead()
  function arcPts(a0, a1, o, n = 10) { const r = []; for (let i = 0; i <= n; i++) r.push(onHead(a0 + (a1 - a0) * i / n, o)); return r; }
  function poly(pts) { return `M ${pts.map(P).join(' L ')} Z`; }
  function hairBack(pp, ow, C, LINE) {
    const c = C(pp.hairCol || '#17141F'), w = f1(ow * 1000) / 1000;
    if (pp.hair === 'bob') return `<path d="${poly([[-HX - 2.5, 13], ...arcPts(Math.PI * 1.03, Math.PI * 1.97, 3.2, 16), [HX + 1.5, 13]])}" fill="${c}" stroke="${LINE}" stroke-width="${w}" stroke-linejoin="round"/>`;
    return '';
  }
  function hairFront(pp, ow, C, LINE) {
    const c = C(pp.hairCol || '#17141F'), w = f1(ow * 1000) / 1000, S = d => `<path d="${d}" fill="${c}" stroke="${LINE}" stroke-width="${w}" stroke-linejoin="round"/>`;
    let g = '';
    if (pp.hair === 'bob') { // crown + straight fringe; the face opening sits toward the facing side
      const top = arcPts(Math.PI * 1.03, Math.PI * 1.97, 3.2, 16);
      g += S(poly([[-HX - 2.5, 11], ...top, [HX + 1.5, 11], [15.5, 11], [15.5, -5.5], [-12.5, -5.5], [-13.5, 6], [-HX + 1, 7]]));
    }
    if (pp.hair === 'curls') {
      const cs = arcPts(Math.PI * .92, Math.PI * 1.9, 1.5, 7);
      g += cs.map(q => `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="6.2" fill="${LINE}"/>`).join('').replace(/r="6.2"/g, `r="${f1(6.2 + ow)}"`);
      g += cs.map(q => `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="6.2" fill="${c}"/>`).join('');
    }
    const gl = (a0, a1, o) => `<path d="M ${arcPts(a0, a1, o, 6).map(P).join(' L ')}" stroke="${lighter(c, .45)}" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".85"/>`;
    if (pp.hair === 'bob' && c !== CROWD) g += gl(Math.PI * 1.3, Math.PI * 1.55, .8);
    if (pp.hair === 'curls' && c !== CROWD) g += arcPts(Math.PI * 1.05, Math.PI * 1.75, 2.4, 4).map(q => `<circle cx="${f1(q[0] - 1.2)}" cy="${f1(q[1] - 1.4)}" r="1.4" fill="${lighter(c, .5)}" opacity=".8"/>`).join('');
    if (pp.hair === 'short') g += S(poly([...arcPts(Math.PI * .95, Math.PI * 1.85, 2.2, 14), [HX * .82, -8.5], [-3, -11.5], [-HX + 3, 3]]));
    if (pp.hair === 'grey') g += S(poly([...arcPts(Math.PI * .8, Math.PI * 1.12, 2, 6), ...arcPts(Math.PI * 1.12, Math.PI * .8, -4, 6)]));
    if (pp.beard) { // follows the jaw from ear to ear, leaves the mouth clear
      const bc = C(pp.beardCol || pp.hairCol || '#2A1D16'), low = pp.beard === 'point' ? 9 : 5;
      const outer = arcPts(Math.PI * .1, Math.PI * .9, 1.8, 16).map(q => [q[0], q[1] + Math.max(0, q[1]) * (low / HY) * (1 - Math.abs(q[0]) / HX)]);
      const inner = [[-15, 7], [-7, 15.6], [2.4, 18.4], [11, 15.6], [16.5, 6.5]];   // v3: opening clears the bigger mouth
      g += `<path d="${poly([...outer, ...inner])}" fill="${bc}" stroke="${LINE}" stroke-width="${w}" stroke-linejoin="round"/>`;
    }
    if (pp.head === 'diadem') {
      const band = arcPts(Math.PI * 1.04, Math.PI * 1.96, 3.4, 12).map(q => [q[0], Math.max(q[1], -7.5) + (q[1] < -7.5 ? 0 : 0)]);
      g += `<path d="M ${P([-HX - 3, -6.5])} Q ${P([0, -4.5])} ${P([HX + 2, -7])}" stroke="${OUT}" stroke-width="${f1(2.6 + 2 * ow)}" fill="none" stroke-linecap="round"/><path d="M ${P([-HX - 3, -6.5])} Q ${P([0, -4.5])} ${P([HX + 2, -7])}" stroke="${GOLD}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
      g += `<path d="M 4.5 -5.5 Q 2 -14 6 -19 Q 10 -17 8.5 -12.5 Q 7.5 -9 8.5 -5.5 Z" fill="${GOLD}" stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round"/><circle cx="6.5" cy="-5.6" r="1.4" fill="#3FB6A8" stroke="${OUT}" stroke-width="${f1(ow * 500) / 1000}"/>`;
      g += `<circle cx="${HX - 1.5}" cy="13.5" r="2.4" fill="none" stroke="${OUT}" stroke-width="${f1(1.4 + 2 * ow)}"/><circle cx="${HX - 1.5}" cy="13.5" r="2.4" fill="none" stroke="${GOLD}" stroke-width="1.4"/>`;
    }
    if (pp.head === 'wreath') g += arcPts(Math.PI * 1.05, Math.PI * 1.95, .5, 8).map((q, k) => `<ellipse cx="${f1(q[0])}" cy="${f1(q[1])}" rx="3.6" ry="1.7" transform="rotate(${f1((Math.PI * 1.05 + k * Math.PI * .9 / 8) * 57.3 + 90)} ${P(q)})" fill="${GOLD}" stroke="${OUT}" stroke-width="${w}"/>`).join('');
    if (pp.head === 'helmet') {
      const dome = arcPts(Math.PI * .92, Math.PI * 2.0, 2.4, 18);
      g += `<path d="${poly([...dome, [HX + 2.4, 2], [16.5, 2], [16.5, -12], [-12, -12], [-13.5, 9], [-HX - 1, 9]])}" fill="#A87438" stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round"/>`;
      const base = onHead(Math.PI * 1.5, 2.4);
      g += `<path d="M ${P(add(base, [-9, 1]))} Q ${P(add(base, [-2, -15]))} ${P(add(base, [16, -6]))} Q ${P(add(base, [4, -6]))} ${P(add(base, [8, 1]))} Z" fill="#9E2F2A" stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round"/>`;
    }
    return g;
  }

  function svg(spec, t) {
    const W = spec.w || 1080, H = spec.h || 1920; UID = 0;
    const acts = spec.actors || [], states = acts.map(a => actorState(a, t));
    const order = acts.map((a, i) => i).sort((i, j) => (acts[i].z ?? states[i].s.y + (acts[i].shadow ? -1e4 : 0)) - (acts[j].z ?? states[j].s.y + (acts[j].shadow ? -1e4 : 0)));
    let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">`;
    order.forEach(i => {
      const st = states[i], a = acts[i];
      if (!spec.qa && !a.shadow && (st.s.op ?? 1) > .01) { const fy = st.s.y + 53 * st.sc; s += `<ellipse cx="${f1(st.s.x)}" cy="${f1(fy + 2)}" rx="${f1(26 * st.sc)}" ry="${f1(4 * st.sc)}" fill="#0A0B14" opacity="${f1(.4 * (st.s.op ?? 1))}"/>`; }
      s += drawPuppet(a, t, st, states, spec, i);
    });
    return s + '</svg>';
  }
  root.PUPPET = { svg, mouthState };
})(typeof window !== 'undefined' ? window : globalThis);
