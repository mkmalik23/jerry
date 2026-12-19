/* puppet.js v2 — Secretive History characters for the figures rig (figures.js, MIT, cherifya/figures).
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
  const darker = (c, k = .86) => { if (!/^#[0-9a-f]{6}$/i.test(c)) return c; const n = parseInt(c.slice(1), 16); return '#' + [16, 8, 0].map(b => Math.round(((n >> b) & 255) * k).toString(16).padStart(2, '0')).join(''); };
  // point on the head ellipse (angle a, 0 = facing direction, PI/2 = down), pushed out by o
  const onHead = (a, o = 0) => [(HX + o) * Math.cos(a), (HY + o) * Math.sin(a)];

  const PROF = {
    f: [[-.22, 8.5, 12], [0, 12.5, 15], [.2, 9, 9.8], [.38, 6.6, 7.2], [.55, 8.6, 7.8], [.68, 12.8, 8.6], [.8, 10.4, 9.2], [.9, 9.6, 9.6], [.97, 4.4, 4.6], [1.02, 3, 3]],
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
    const ow = (3 + Math.max(0, sc - 3.3) * .35) / sc;
    const C = c => crowd ? CROWD : c, LINE = crowd ? CROWD : OUT;
    const SK = C(HEAD), CL = C(pp.cloth), TR = C(pp.trim);
    const shape = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" stroke="${LINE}" stroke-width="${f1(ow * 1000) / 1000}" stroke-linejoin="round" stroke-linecap="round"${extra}/>`;
    // capsule chain: outline pass then fill pass, so joints stay clean and round
    const chain = (pts, w, fill) => {
      const seg = (col, ww) => pts.slice(1).map((q, i) => `<line x1="${f1(pts[i][0])}" y1="${f1(pts[i][1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${col}" stroke-width="${f1(ww * 100) / 100}" stroke-linecap="round"/>`).join('');
      return seg(LINE, w + 2 * ow) + seg(fill, w);
    };
    const mitten = (h, r = 4.3) => `<circle cx="${f1(h[0])}" cy="${f1(h[1])}" r="${r}" fill="${SK}" stroke="${LINE}" stroke-width="${f1(ow * 1000) / 1000}"/>`;
    const shoe = ft => chain([add(ft, [-1.5, -.5]), add(ft, [5, .8])], 4.2, C(SHOE));
    const HIP = [0, p.dy], neck = sub(p.neck, HIP), u = nrm(neck), v = perp(u), L = len(neck);
    const at = (a, off) => add(add(mul(u, a * L), mul(v, off)), HIP);
    const torso = prof => smooth([...prof.map(([a, f]) => at(a, f)), ...prof.slice().reverse().map(([a, , b]) => at(a, -b))]);
    const clip = (cid, d) => `<clipPath id="${cid}"><path d="${d}"/></clipPath>`;
    const AW = 5.8, LW = 6.4;
    let g = '', defs = '';

    // cloak (behind everything)
    if (pp.cloak) {
      const top = add(p.sh, mul(v, -8)), hemY = Math.max(p.ll[1][1], p.rl[1][1]) - 8;
      g += shape(smooth([add(p.sh, mul(v, 4)), top, [-20 - lag, p.dy + 10], [-22 - lag * 1.3 + 2 * nz(sd + 7, t * .7), hemY], [4 - lag * .5, hemY + 2], [6, p.dy + 8]]), C(pp.cloak));
    }
    // far arm and far leg
    const shF = add(p.sh, mul(v, 3)), shB = add(p.sh, mul(v, -4));
    g += chain([shB, p.la[0], p.la[1]], AW, C(darker(HEAD, .9))) + mitten(p.la[1]);
    const legTop = off => [off, p.dy + 2];
    if (pp.outfit !== 'gown') g += chain([legTop(-4), p.ll[0], p.ll[1]], LW, SK) + shoe(p.ll[1]);
    // skirt / tunic with one cel-shadow edge
    const celEdge = (cid, d, fill) => {
      defs += clip(cid, d);
      return `<path d="${d}" fill="${fill}"/>` +
        `<g clip-path="url(#${cid})"><rect x="-80" y="-200" width="${f1(72 + lag * .3)}" height="400" fill="${darker(fill, .86)}" transform="rotate(8)"/></g>` +
        `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="${f1(ow * 1000) / 1000}" stroke-linejoin="round"/>`;
    };
    if (pp.outfit === 'gown') {
      const fy = Math.max(p.ll[1][1], p.rl[1][1]), xs = [p.ll[1][0], p.rl[1][0]], x0 = Math.min(...xs) - 7 - lag * .5, x1 = Math.max(...xs) + 6;
      const kn = mix(p.ll[0], p.rl[0], .5), kb = Math.min(p.ll[0][0], p.rl[0][0]), kf = Math.max(p.ll[0][0], p.rl[0][0]);
      const hw = curvy ? [15, 12.5] : [12, 11];
      const d = smooth([at(.12, -9.5), at(-.08, -hw[0]), [kb - 6, kn[1] - 4], [x0, fy - 6], [x0 - 4, fy + 1], [(x0 + x1) / 2, fy + 2.5], [x1 + 3, fy + 1], [x1 - 1, fy - 6], [kf + 5, kn[1] - 4], at(-.08, hw[1]), at(.12, 9)]);
      g += crowd ? shape(d, CL) : celEdge(id + 'k', d, CL);
    }
    // near leg: full for tunics; for a gown only below the slit, which opens at mid-thigh
    if (pp.outfit === 'gown') {
      const sl = mix(legTop(4), p.rl[0], .5);
      g += chain([sl, p.rl[0], p.rl[1]], LW, SK) + shoe(p.rl[1]);
      if (!crowd) g += `<path d="M ${P(add(sl, [-5, -4]))} Q ${P(add(sl, [0, -1.5]))} ${P(add(sl, [6, -5]))}" stroke="${OUT}" stroke-width="${f1(ow * 1000) / 1000}" fill="none" stroke-linecap="round"/>`;
    } else g += chain([legTop(4), p.rl[0], p.rl[1]], LW, SK) + shoe(p.rl[1]);
    if (pp.outfit === 'chiton' || pp.outfit === 'armor') {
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
    g += chain([shF, p.ra[0], p.ra[1]], AW, SK);
    if (fem && !crowd) {
      const b1 = mix(shF, p.ra[0], .55), d1 = perp(nrm(sub(p.ra[0], shF)));
      g += chain([add(b1, mul(d1, 3.6)), add(b1, mul(d1, -3.6))], 1.8, GOLD);
    }
    if (!crowd && s.item) g += prop(s.item, p.ra[1], (s.irot || 0) - lag * 1.5, ow);
    g += mitten(p.ra[1]);

    // head
    const H = p.head;
    let gx = 1, gy = 0; const others = all.filter(o => o !== st && (o.s.op ?? 1) > .3);
    if (others.length) { const o = others.reduce((m, q) => Math.abs(q.s.x - s.x) < Math.abs(m.s.x - s.x) ? q : m); gx = 1.2 * cl((o.s.x - s.x) * Math.sign(fc || 1) / 120, -1, 1); }
    if (s.gaze) { gx = s.gaze[0]; gy = s.gaze[1]; }
    const tilt = f1(nz(sd + 41, t * .4) * 3 + (X.name === 'sad' ? 6 : 0) + (s.tilt || 0));
    let hd = hairBack(pp, ow, C, LINE);
    hd += `<ellipse rx="${HX}" ry="${HY}" fill="${SK}" stroke="${LINE}" stroke-width="${f1(ow * 1000) / 1000}"/>`;
    if (!crowd) hd += face(pp, X.name, gx, gy, blinking(sd, t), mouthState(ac.vis, t), ow);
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

  function face(pp, e, gx, gy, blink, ms, ow) {
    const fem = pp.body === 'f', ex = [-5, 8.4], ey = 2.2;
    let g = '';
    const bt = { angry: [-3, 2.5], worried: [2.6, -1.8], sad: [2.6, -1.8], surprised: [-2.2, -2.2], determined: [-1.5, 1.2], smirk: [0, -1.8], laughing: [-1, -1] }[e] || [0, 0];
    const lift = e === 'surprised' ? -1.8 : 0;
    ex.forEach((x, k) => { // brows: 80% of the emotion
      const y0 = ey - 6.4 + lift, sgn = k ? 1 : -1, ins = bt[0] * .5, out = bt[1] * .5;
      const a = [x - 2.6 * sgn * -1 - (k ? 2.6 : -2.6) + (k ? 0 : 0), y0 + ins];
      const pIn = [x + (k ? -2.6 : 2.6), y0 + ins], pOut = [x + (k ? 2.8 : -2.8), y0 + out];
      g += `<path d="M ${P(pIn)} Q ${P([x, y0 - 1.1])} ${P(pOut)}" stroke="${OUT}" stroke-width="${f1(1.16 * 100) / 100}" fill="none" stroke-linecap="round"/>`;
    });
    ex.forEach((x, k) => {
      if (pp.scar === 'right' && k === 1) { // Philip lost his right eye at Methone, 354 BC
        g += `<path d="M ${P([x - 2.4, ey])} Q ${P([x, ey + 1.1])} ${P([x + 2.4, ey])}" stroke="${OUT}" stroke-width="1" fill="none" stroke-linecap="round"/>`;
        g += `<path d="M ${P([x - 1.2, ey - 6.5])} L ${P([x + 1.6, ey + 4.5])}" stroke="#A8655C" stroke-width="1.1" stroke-linecap="round"/>`;
        return;
      }
      const cx = x + gx * .9, cy = ey + gy * .8;
      if (blink || e === 'sleep') g += `<path d="M ${P([x - 2.2, ey])} Q ${P([x, ey + 1.3])} ${P([x + 2.2, ey])}" stroke="${OUT}" stroke-width="1" fill="none" stroke-linecap="round"/>`;
      else g += `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="1.82" ry="${e === 'surprised' ? 3.1 : 2.65}" fill="${OUT}"/>`;
      if (fem && !blink) { // two tiny lash ticks on the outer corner
        const ox = k ? cx + 1.6 : cx - 1.6, dir = k ? 1 : -1;
        g += `<path d="M ${P([ox, cy - 1.8])} l ${f1(dir * 1.3)} -.9 M ${P([ox + dir * .3, cy - .9])} l ${f1(dir * 1.4)} -.3" stroke="${OUT}" stroke-width=".7" stroke-linecap="round"/>`;
      }
    });
    const mx = 2, my = 10.4;
    if (ms > 0 || e === 'surprised') {
      const st = Math.max(ms, e === 'surprised' ? 2 : 0), rx = st === 2 ? 2.4 : 1.9, ry = st === 2 ? 2.5 : 1.25;
      g += `<ellipse cx="${mx}" cy="${f1(my + ry * .4)}" rx="${rx}" ry="${ry}" fill="${MOUTH}" stroke="${OUT}" stroke-width=".6"/>`;
    } else {
      const c = { happy: -1.8, laughing: -2.2, smirk: -1, sad: 1.6, worried: .8, angry: 1.1 }[e] ?? -.3, sk = e === 'smirk' ? -.9 : 0;
      g += `<path d="M ${P([mx - 2.6, my])} Q ${P([mx, my - c])} ${P([mx + 2.6, my + sk])}" stroke="${OUT}" stroke-width="1" fill="none" stroke-linecap="round"/>`;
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
    if (pp.hair === 'short') g += S(poly([...arcPts(Math.PI * .95, Math.PI * 1.85, 2.2, 14), [HX * .82, -8.5], [-3, -11.5], [-HX + 3, 3]]));
    if (pp.hair === 'grey') g += S(poly([...arcPts(Math.PI * .8, Math.PI * 1.12, 2, 6), ...arcPts(Math.PI * 1.12, Math.PI * .8, -4, 6)]));
    if (pp.beard) { // follows the jaw from ear to ear, leaves the mouth clear
      const bc = C(pp.beardCol || pp.hairCol || '#2A1D16'), low = pp.beard === 'point' ? 9 : 5;
      const outer = arcPts(Math.PI * .1, Math.PI * .9, 1.8, 16).map(q => [q[0], q[1] + Math.max(0, q[1]) * (low / HY) * (1 - Math.abs(q[0]) / HX)]);
      const inner = [[-15, 7], [-6, 13.4], [2, 13.8], [10, 13.4], [16.5, 6.5]];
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
      g += `<path d="${poly([...dome, [HX + 2.4, 2], [13, 2], [13, -5], [-3, -5], [-6, 9], [-HX - 1, 9]])}" fill="#A87438" stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round"/>`;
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
