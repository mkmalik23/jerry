/* puppet.js — Secretive History "Tier A" body style for the figures rig (figures.js, MIT, cherifya/figures).
 * Round white heads, flat-fill curvy bodies, soft rim light. Reuses the figures skeleton, springs, walks,
 * blinks and gaze; only the drawing is new. Every frame is a pure function of (spec, t).
 *
 * Actor fields (on top of the figures spec):
 *   pup: { body:'f'|'m', skin, hair:'bob'|'curls'|'short'|'grey'|'none', hairCol, beard:false|'full'|'point',
 *          beardCol, outfit:'gown'|'chiton'|'armor', cloth, trim, cloak:false|color, head:false|'diadem'|'wreath'|'helmet',
 *          scar:false|'right', lashes:bool, lips:color, aura:bool, rim:color }
 *   vis: [[t,'A'..'H'|'X'], ...]   Rhubarb mouth cues (seconds, scene time)
 *   blur: px                       depth-of-field blur for background actors
 */
(function (root) {
  const F = root.FIGURES, _ = F._;
  const { actorState, hsh, nz, cl, f1 } = _;
  const GOLD = '#e7b555', GOLD_D = '#a8762a', INK = '#1d1830';
  const OPEN = { X: 0, A: 0.02, B: 0.25, C: 0.5, D: 0.9, E: 0.55, F: 0.3, G: 0.18, H: 0.45 };

  // ---------- geometry helpers ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k], len = a => Math.hypot(a[0], a[1]) || 1e-6;
  const nrm = a => mul(a, 1 / len(a)), perp = a => [-a[1], a[0]];
  const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  // closed Catmull-Rom spline through points -> smooth SVG path
  function smooth(P, closed = true) {
    const n = P.length; if (n < 3) return '';
    const g = i => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
    let d = `M ${f1(P[0][0])} ${f1(P[0][1])}`;
    const m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      const c1 = add(p1, mul(sub(p2, p0), 1 / 6)), c2 = sub(p2, mul(sub(p3, p1), 1 / 6));
      d += ` C ${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
    }
    return d + (closed ? ' Z' : '');
  }
  // tapered limb through pts with half-widths ws (rounded ends)
  function limb(pts, ws) {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const N = perp(nrm(sub(b, a)));
      L.push(add(pts[i], mul(N, ws[i]))); R.push(sub(pts[i], mul(N, ws[i])));
    }
    const d0 = nrm(sub(pts[0], pts[1])), d1 = nrm(sub(pts[n - 1], pts[n - 2]));
    const cap0 = add(pts[0], mul(d0, ws[0] * .8)), cap1 = add(pts[n - 1], mul(d1, ws[n - 1] * .8));
    return smooth([cap0, ...L, cap1, ...R.reverse()]);
  }
  // points along hip->neck axis; a in [~-0.2,1], side +1 front, -1 back
  let HIPY = 0;
  function torsoPts(neck, prof) {
    const L = len(neck), u = nrm(neck), v = perp(u); // v points to the front (+x when facing right)
    const at = (a, off) => add(add(mul(u, a * L), mul(v, off)), [0, HIPY]);
    const front = prof.map(([a, f]) => at(a, f)), back = prof.map(([a, , b]) => at(a, -b)).reverse();
    return { pts: [...front, ...back], at };
  }
  const PROF = {
    f: [[-.22, 8.5, 12], [0, 12.5, 15.5], [.2, 9, 9.8], [.38, 6.4, 7], [.55, 8.6, 7.8], [.68, 13.4, 8.6], [.8, 10.5, 9.2], [.9, 9.6, 9.6], [.97, 4.2, 4.6], [1.02, 2.8, 2.8]],
    m: [[-.2, 10, 11], [0, 12, 12.5], [.3, 11, 11], [.55, 12.5, 12], [.75, 14, 13.5], [.9, 14.5, 14.5], [.97, 6, 6], [1.02, 4, 4]],
  };

  function mouthOpen(vis, t) {
    if (!vis || !vis.length) return 0;
    let i = -1; while (i + 1 < vis.length && vis[i + 1][0] <= t) i++;
    if (i < 0) return 0;
    const cur = OPEN[vis[i][1]] ?? 0, prev = i > 0 ? (OPEN[vis[i - 1][1]] ?? 0) : 0;
    return prev + (cur - prev) * cl((t - vis[i][0]) / 0.06);
  }

  // ---------- face (head-local, facing right) ----------
  function face(pp, X, gaze, blink, open, t, sd) {
    const e = X.name, fem = pp.body === 'f';
    const ex = [-4.2, 8.6], ey = -1, gx = gaze[0] * .9, gy = gaze[1] * .8;
    let g = '';
    // brows
    const bt = { angry: [-3, 3], worried: [3, -2], sad: [3, -2], surprised: [-2.5, -2.5], determined: [-1.5, 1.5], smirk: [0, -2] }[e] || [0, 0];
    ex.forEach((x, k) => {
      const s = k ? 1 : .86, y0 = ey - 6.2 + (e === 'surprised' ? -1.6 : 0);
      const ins = bt[0] * (k ? 1 : -1) * .35, out = bt[1] * (k ? 1 : -1) * .35;
      const a = [x - 3.2 * s, y0 + (k ? ins : out)], b = [x + 3.2 * s, y0 + (k ? out : ins)];
      g += `<path d="M ${f1(a[0])} ${f1(a[1])} Q ${f1(x)} ${f1(y0 - 1.6)} ${f1(b[0])} ${f1(b[1])}" stroke="${pp.hairCol || INK}" stroke-width="${fem ? 1.1 : 1.7}" fill="none" stroke-linecap="round"/>`;
    });
    // eyes
    ex.forEach((x, k) => {
      const s = k ? 1 : .86;
      if (pp.scar === 'right' && k === 1) { // Philip lost his right eye at Methone (354 BC)
        g += `<path d="M ${f1(x - 3)} ${f1(ey)} Q ${f1(x)} ${f1(ey + 1.4)} ${f1(x + 3)} ${f1(ey)}" stroke="${INK}" stroke-width="1.4" fill="none" stroke-linecap="round"/>` +
             `<path d="M ${f1(x - 1)} ${f1(ey - 7)} L ${f1(x + 2)} ${f1(ey + 5)}" stroke="#b0645a" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>`;
        return;
      }
      const ry = (e === 'sleep' ? .25 : (e === 'surprised' ? 3.4 : 2.8)) * blink * s, rx = 2.3 * s;
      if (blink < .2) g += `<path d="M ${f1(x - 2.6 * s)} ${f1(ey)} Q ${f1(x)} ${f1(ey + 1.2)} ${f1(x + 2.6 * s)} ${f1(ey)}" stroke="${INK}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
      else {
        g += `<ellipse cx="${f1(x + gx)}" cy="${f1(ey + gy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${INK}"/>`;
        g += `<circle cx="${f1(x + gx + .8)}" cy="${f1(ey + gy - ry * .45)}" r="${f1(.75 * s)}" fill="#fff" opacity=".9"/>`;
      }
      if (fem) { // kohl wing + lashes
        const yl = ey - ry * .9;
        g += `<path d="M ${f1(x - 3 * s)} ${f1(ey - .6)} Q ${f1(x)} ${f1(yl - 1.2)} ${f1(x + 3.2 * s)} ${f1(ey - .8)} L ${f1(x + 6 * s)} ${f1(ey - 2.4)}" stroke="${INK}" stroke-width="1.15" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
        g += [0, 1, 2].map(j => { const px = x + (1.2 + j * 1.1) * s, py = yl + j * .25; return `<line x1="${f1(px)}" y1="${f1(py)}" x2="${f1(px + .9)}" y2="${f1(py - 1.5)}" stroke="${INK}" stroke-width=".8" stroke-linecap="round"/>`; }).join('');
      }
    });
    // blush
    if (fem) g += `<ellipse cx="-5" cy="5" rx="2.6" ry="1.3" fill="#e58a8a" opacity=".28"/><ellipse cx="11" cy="5" rx="2.6" ry="1.3" fill="#e58a8a" opacity=".28"/>`;
    // mouth
    const mx = 3.6, my = 8.8, lc = pp.lips || (fem ? '#b23a4b' : '#8d4b4b');
    if (open > .06 || e === 'surprised') {
      const o = Math.max(open, e === 'surprised' ? .7 : 0), rx = 2.4 + o * .8, ry = .8 + o * 2.6;
      g += `<ellipse cx="${mx}" cy="${f1(my + ry * .35)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="#3a1520" stroke="${lc}" stroke-width="${fem ? 1.3 : .9}"/>`;
      if (o > .4) g += `<rect x="${f1(mx - rx * .6)}" y="${f1(my + ry * .35 - ry + .3)}" width="${f1(rx * 1.2)}" height="1" rx=".4" fill="#f4ede4" opacity=".9"/>`;
    } else {
      const c = { happy: -2.4, laughing: -3, smirk: -1.2, sad: 2, worried: 1, angry: 1.4 }[e] || -.4;
      const sk = e === 'smirk' ? -1.2 : 0;
      if (fem) g += `<path d="M ${f1(mx - 2.8)} ${f1(my)} Q ${f1(mx)} ${f1(my + 1.6 - c * .6)} ${f1(mx + 2.8)} ${f1(my + sk)} Q ${f1(mx)} ${f1(my - 1.3)} ${f1(mx - 2.8)} ${f1(my)} Z" fill="${lc}"/>`;
      g += `<path d="M ${f1(mx - 3)} ${f1(my)} Q ${f1(mx)} ${f1(my - c)} ${f1(mx + 3)} ${f1(my + sk)}" stroke="${fem ? '#6b1c2a' : INK}" stroke-width="${fem ? .9 : 1.3}" fill="none" stroke-linecap="round"/>`;
    }
    return g;
  }

  // ---------- hair / headwear (head-local) ----------
  function hairBack(pp) {
    const c = pp.hairCol || '#141220';
    if (pp.hair === 'bob') return `<path d="M -21 13 L -23 -4 Q -24 -28 0 -28 Q 23 -28 23 -6 L 22 13 Q 0 17 -21 13 Z" fill="${c}"/>`;
    if (pp.hair === 'curls') return [[-17, -6], [-19, 4], [-12, -16], [0, -20], [12, -17], [-16, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${c}"/>`).join('');
    return '';
  }
  function hairFront(pp, t, sd) {
    const c = pp.hairCol || '#141220';
    let g = '';
    if (pp.hair === 'bob') {
      g += `<path d="M -23 -4 Q -24 -28 0 -28 Q 23 -28 23 -6 L 22 13 L 15.5 13 L 16 -7.5 Q 0 -8.5 -14 -7.5 L -15 5 L -21 6 Z" fill="${c}"/>`;
      g += `<path d="M -15 -22 Q -4 -26 8 -23" stroke="#4a4466" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>`;
      g += [-10, -5, 0, 5, 10].map(x => `<line x1="${x}" y1="-14" x2="${x}" y2="-8" stroke="#2b2740" stroke-width=".7"/>`).join('');
    }
    if (pp.hair === 'curls') g += [[-8, -19], [2, -21], [12, -18], [18, -11], [-15, -13]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c}"/><path d="M ${x - 3} ${y - 1} q 3 -3 5 0" stroke="#f3d27a" stroke-width=".9" fill="none" opacity=".7"/>`).join('');
    if (pp.hair === 'short') g += `<path d="M -20 4 Q -23 -24 0 -24 Q 21 -24 20 -8 Q 8 -15 -6 -13 Q -14 -10 -15 4 Z" fill="${c}"/>`;
    if (pp.hair === 'grey') g += `<path d="M -20 6 Q -22 -8 -15 -12 L -12 -4 Q -14 2 -15 8 Z" fill="${c}"/><path d="M 18 -8 Q 21 -2 19 6 L 16 4 Z" fill="${c}"/>`;
    if (pp.beard === 'full') g += `<path d="M -16 2 Q -15 24 4 25 Q 19 24 19 4 Q 16 13 10 12 Q 4 15 -2 12 Q -10 12 -16 2 Z" fill="${pp.beardCol || c}"/>`;
    if (pp.beard === 'point') g += `<path d="M -15 4 Q -10 20 4 30 Q 16 20 19 5 Q 14 13 9 12 Q 4 14 -1 12 Q -9 12 -15 4 Z" fill="${pp.beardCol || c}"/>`;
    if (pp.head === 'diadem') {
      g += `<path d="M -22 -9 Q 0 -4 22 -10" stroke="${GOLD}" stroke-width="2.6" fill="none"/>`;
      g += `<path d="M 6 -7 Q 3 -16 7 -21 Q 11 -18 9 -14 Q 8 -11 9 -7 Z" fill="${GOLD}" stroke="${GOLD_D}" stroke-width=".6"/>`; // uraeus
      g += `<circle cx="7.4" cy="-6.6" r="1.6" fill="#3fb6a8"/>`;
      g += `<path d="M 19 8 a 3.2 3.2 0 1 0 .1 0" stroke="${GOLD}" stroke-width="1.4" fill="none"/>`; // earring
    }
    if (pp.head === 'wreath') g += [...Array(9)].map((_, k) => { const a = Math.PI * (1.05 + k * .11), x = 21 * Math.cos(a) * 1.02, y = 21 * Math.sin(a) * .62 - 8; return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="3.4" ry="1.6" transform="rotate(${f1(a * 57.3 + 60)} ${f1(x)} ${f1(y)})" fill="${GOLD}" stroke="${GOLD_D}" stroke-width=".5"/>`; }).join('');
    if (pp.head === 'helmet') {
      g += `<path d="M -22 8 Q -25 -27 0 -27 Q 24 -27 22 -4 L 22 3 L 13 3 L 13 -6 L -2 -6 L -6 8 Z" fill="#b07a3a" stroke="#6e4720" stroke-width="1"/>`;
      g += `<path d="M -16 -26 Q 4 -46 26 -30 Q 6 -34 -16 -26 Z" fill="#a8322d"/>`;
    }
    return g;
  }

  // ---------- body ----------
  function drawPuppet(ac, t, st, all) {
    const { s, sc, fc, sq, bobY, hop, X, blink, lag, sd } = st;
    if ((s.op ?? 1) <= .01) return '';
    const p = st.pp || (st.pp = stretch(st.p, (ac.pup || {}).body === 'm' ? 1.3 : 1.42));
    const pp = Object.assign({ body: 'f', skin: '#f6ece2', hair: 'bob', outfit: 'gown', cloth: '#f1e6cf', trim: GOLD }, ac.pup || {});
    const sh = !!ac.shadow, SK = sh ? '#1a1730' : pp.skin, CL = sh ? '#1a1730' : pp.cloth, TR = sh ? '#1a1730' : pp.trim;
    const fem = pp.body === 'f', CLG = sh ? SK : (pp.flat ? CL : 'url(#pp-cloth)');
    const sw = fem ? 1 : 1.25;
    HIPY = p.dy; const HIP = [0, p.dy], neck = sub(p.neck, HIP), shp = p.sh, u = nrm(neck), v = perp(u);
    let g = '';
    if (s.glow || pp.aura) g += `<circle cx="0" cy="${f1(p.dy - 40)}" r="${f1(95 + 5 * Math.sin(t * 2.4))}" fill="url(#pp-aura)" opacity="${f1(s.glow ?? .55)}"/>`;
    // cloak behind everything
    if (pp.cloak) {
      const top = add(shp, mul(v, -9)), hem = [f1(-22 - lag * 1.4 + 3 * nz(sd + 7, t * .7)), p.ll[1][1] - 6];
      g += `<path d="${smooth([add(shp, mul(v, 6)), top, [-24 - lag, p.dy + 8], hem, [6 - lag * .6, p.ll[1][1] - 4], [8, p.dy + 10]])}" fill="${sh ? SK : pp.cloak}"/>`;
    }
    const shoulderF = add(shp, mul(v, 3.5 * sw)), shoulderB = add(shp, mul(v, -4.5 * sw));
    const armW = fem ? [3.7, 2.8, 2.2] : [5.6, 4.6, 3.8];
    const arm = (k, sP) => { const [e, h] = p[k]; return limb([sP, e, h], armW) + `<circle cx="${f1(h[0])}" cy="${f1(h[1])}" r="${fem ? 2.7 : 4}" fill="${SK}"/>`; };
    const legW = fem ? [7.8, 4.3, 4.8, 2.3] : [9, 6, 6.2, 3.8];
    const leg = (k, off) => { const [kn, ft] = p[k], hp = [off, p.dy + 2]; return limb([hp, kn, mix(kn, ft, .35), ft], legW); };
    const foot = (k, col) => { const ft = p[k][1]; return `<ellipse cx="${f1(ft[0] + 3.5)}" cy="${f1(ft[1] + 1)}" rx="${fem ? 5.5 : 6.5}" ry="2.6" fill="${col}"/>`; };
    // far arm + far leg
    g += `<g fill="${SK}" opacity="${sh ? 1 : .93}"><path d="${''}"/></g>`;
    g += `<path d="${limb([shoulderB, p.la[0], p.la[1]], armW)}" fill="${sh ? SK : shade(SK)}"/><circle cx="${f1(p.la[1][0])}" cy="${f1(p.la[1][1])}" r="${fem ? 2.7 : 4}" fill="${sh ? SK : shade(SK)}"/>`;
    if (pp.outfit !== 'gown') { g += `<path d="${leg('ll', -5)}" fill="${sh ? SK : shade(SK)}"/>` + foot('ll', sh ? SK : '#6e4a2a'); }
    // skirt (gown) behind near leg
    const T = torsoPts(neck, PROF[fem ? 'f' : 'm']);
    if (pp.outfit === 'gown') {
      const fy = Math.max(p.ll[1][1], p.rl[1][1]), xs = [p.ll[1][0], p.rl[1][0]], x0 = Math.min(...xs) - 7 - lag * .5, x1 = Math.max(...xs) + 6;
      const sway = 1.2 * nz(sd + 3, t * .9), kn = mix(p.ll[0], p.rl[0], .5), kb = Math.min(p.ll[0][0], p.rl[0][0]), kf = Math.max(p.ll[0][0], p.rl[0][0]);
      g += `<path d="${smooth([T.at(.12, -9.5), T.at(-.08, -15.5), [kb - 7, kn[1] - 4], [x0 + sway, fy - 6], [x0 - 5, fy + 2], [(x0 + x1) / 2, fy + 3.5], [x1 + 4, fy + 2], [x1 - 1 + sway, fy - 6], [kf + 5, kn[1] - 4], T.at(-.08, 12.5), T.at(.12, 9)])}" fill="${CLG}"/>`;
      g += `<path d="M ${f1(x0 - 5)} ${f1(fy + 1.6)} Q ${f1((x0 + x1) / 2)} ${f1(fy + 4.6)} ${f1(x1 + 4)} ${f1(fy + 1.6)}" stroke="${TR}" stroke-width="1.8" fill="none"/>`;
      g += `<path d="M ${f1(T.at(-.05, -6)[0])} ${f1(T.at(-.05, -6)[1])} Q ${f1(kb - 2)} ${f1(kn[1])} ${f1(x0 + 3)} ${f1(fy)}" stroke="${sh ? SK : '#cdb991'}" stroke-width="1" fill="none" opacity=".8"/>`;
    }
    // near leg (through the slit for a gown)
    g += `<path d="${leg('rl', 4)}" fill="${SK}"/>` + foot('rl', sh ? SK : (fem ? GOLD : '#6e4a2a'));
    if (fem && !sh) { const a = p.rl[1]; g += `<path d="M ${f1(a[0] - 2.5)} ${f1(a[1] - 4)} L ${f1(a[0] + 2.5)} ${f1(a[1] - 6)}" stroke="${GOLD}" stroke-width="1.3"/>`; }
    if (pp.outfit === 'gown') { // gown fabric over the top of the near thigh, the leg shows below the slit
      const kn = p.rl[0], hp = [4, p.dy + 2], sl = mix(hp, kn, .42);
      g += `<path d="${limb([[hp[0] - 3, hp[1] - 6], hp, sl], [11, 10, 8.6])}" fill="${CLG}"/>`;
      if (!sh) g += `<path d="M ${f1(sl[0] - 8)} ${f1(sl[1] + 2)} Q ${f1(sl[0])} ${f1(sl[1] - 3)} ${f1(sl[0] + 8.5)} ${f1(sl[1] - 1)}" stroke="${TR}" stroke-width="1.4" fill="none"/>`;
    }
    // short tunic / armour skirt
    if (pp.outfit === 'chiton' || pp.outfit === 'armor') {
      const kn = mix(p.ll[0], p.rl[0], .5), hy = Math.max(p.ll[0][1], p.rl[0][1]) - 6;
      g += `<path d="${smooth([T.at(.15, -13), [Math.min(p.ll[0][0], p.rl[0][0]) - 9 - lag * .4, hy], [kn[0], hy + 2.5], [Math.max(p.ll[0][0], p.rl[0][0]) + 9, hy], T.at(.15, 13)])}" fill="${pp.outfit === 'armor' ? (sh ? SK : '#e7dcc4') : CL}"/>`;
      if (pp.outfit === 'armor' && !sh) g += [-8, -3, 2, 7, 12].map(x => `<line x1="${x}" y1="${f1(p.dy + 4)}" x2="${f1(x + (kn[0] - 2) * .1)}" y2="${f1(hy)}" stroke="#a89878" stroke-width="1"/>`).join('');
    }
    // torso: skin, then clothing up to the neckline
    g += `<path d="${smooth(T.pts)}" fill="${SK}"/>`;
    if (pp.outfit === 'gown') {
      const prof = PROF.f.filter(([a]) => a <= .72).concat([[.75, 12.5, 10]]);
      const B = torsoPts(neck, prof);
      g += `<path d="${smooth(B.pts)}" fill="${CLG}"/>`;
      if (!sh) {
        g += `<path d="M ${f1(B.at(.73, 12.5)[0])} ${f1(B.at(.73, 12.5)[1])} Q ${f1(B.at(.7, 4)[0])} ${f1(B.at(.7, 4)[1])} ${f1(B.at(.75, -10)[0])} ${f1(B.at(.75, -10)[1])}" stroke="${TR}" stroke-width="1.6" fill="none"/>`;
        g += `<path d="M ${f1(T.at(.36, 8)[0])} ${f1(T.at(.36, 8)[1])} L ${f1(T.at(.36, -8.6)[0])} ${f1(T.at(.36, -8.6)[1])}" stroke="${TR}" stroke-width="2.6"/>`; // belt
        const bk = T.at(.36, 6);
        g += `<path d="M ${f1(bk[0])} ${f1(bk[1])} Q ${f1(bk[0] + 2 - lag)} ${f1(bk[1] + 14)} ${f1(bk[0] - 1 - lag * 1.6)} ${f1(bk[1] + 30)}" stroke="${TR}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
        g += `<path d="M ${f1(T.at(.62, 13)[0])} ${f1(T.at(.62, 13)[1])} Q ${f1(T.at(.66, 16)[0])} ${f1(T.at(.66, 16)[1])} ${f1(T.at(.72, 12.4)[0])} ${f1(T.at(.72, 12.4)[1])}" stroke="#d6c7a8" stroke-width=".8" fill="none"/>`;
        // usekh broad collar
        const c0 = T.at(.97, 0);
        g += [8, 5.5, 3].map((r, k) => `<path d="M ${f1(c0[0] - r - 3)} ${f1(c0[1] + 1)} Q ${f1(c0[0] + 1)} ${f1(c0[1] + r * 1.5 + 2)} ${f1(c0[0] + r + 4)} ${f1(c0[1] + 1)}" stroke="${['#3fb6a8', GOLD, '#c0453b'][k]}" stroke-width="2.3" fill="none" stroke-linecap="round"/>`).join('');
      }
    } else if (!sh) {
      if (pp.outfit === 'armor') g += `<path d="${smooth(torsoPts(neck, PROF.m.filter(([a]) => a <= .9)).pts)}" fill="#b07a3a"/><path d="M ${f1(T.at(.6, 10)[0])} ${f1(T.at(.6, 10)[1])} Q ${f1(T.at(.55, 0)[0])} ${f1(T.at(.55, 0)[1] + 3)} ${f1(T.at(.6, -10)[0])} ${f1(T.at(.6, -10)[1])}" stroke="#6e4720" stroke-width="1.2" fill="none"/>`;
      else g += `<path d="${smooth(torsoPts(neck, PROF.m.filter(([a]) => a <= .9).concat([[.93, 8, 13]])).pts)}" fill="${CL}"/><path d="M ${f1(T.at(.25, 12)[0])} ${f1(T.at(.25, 12)[1])} L ${f1(T.at(.25, -12)[0])} ${f1(T.at(.25, -12)[1])}" stroke="${TR}" stroke-width="2.4"/>`;
    }
    // near arm + armbands
    g += `<path d="${limb([shoulderF, p.ra[0], p.ra[1]], armW)}" fill="${SK}"/><circle cx="${f1(p.ra[1][0])}" cy="${f1(p.ra[1][1])}" r="${fem ? 2.7 : 4}" fill="${SK}"/>`;
    if (fem && !sh) {
      const b1 = mix(shoulderF, p.ra[0], .55), b2 = mix(p.ra[0], p.ra[1], .82), d1 = perp(nrm(sub(p.ra[0], shoulderF))), d2 = perp(nrm(sub(p.ra[1], p.ra[0])));
      g += [[b1, d1, 4.4], [b2, d2, 3.3]].map(([b, d, w]) => `<line x1="${f1(b[0] + d[0] * w)}" y1="${f1(b[1] + d[1] * w)}" x2="${f1(b[0] - d[0] * w)}" y2="${f1(b[1] - d[1] * w)}" stroke="${GOLD}" stroke-width="2.2" stroke-linecap="round"/>`).join('');
    }
    // head
    const hx = p.head[0], hy = p.head[1];
    let gx = 1.1, gy = 0; const others = all.filter(o => o !== st && (o.s.op ?? 1) > .3);
    if (others.length) { const o = others.reduce((m, q) => Math.abs(q.s.x - s.x) < Math.abs(m.s.x - s.x) ? q : m), dx = (o.s.x - s.x) * Math.sign(fc || 1); gx = 1.3 * cl(dx / 120, -1, 1); gy = cl((o.s.y - s.y) / 300, -1, 1); }
    if (s.gaze) { gx = s.gaze[0]; gy = s.gaze[1]; }
    gx += .4 * nz(sd + 31, t * .8); gy += .3 * nz(sd + 37, t * .7);
    const tilt = f1(nz(sd + 41, t * .4) * 3 + (X.name === 'sad' ? 6 : 0) + (s.tilt || 0));
    const open = mouthOpen(ac.vis, t);
    let hd = hairBack(pp, sh);
    hd += `<circle r="20" fill="${sh ? SK : 'url(#pp-head)'}"/>`;
    if (!sh) hd += face(pp, X, [gx, gy], blink, open, t, sd);
    hd += hairFront(pp, t, sd);
    g += `<g transform="translate(${f1(hx)} ${f1(hy)}) rotate(${tilt})">${hd}</g>`;
    // held prop
    if (s.item === 'cup' || s.item === 'goblet') { const h = p.ra[1]; g += `<g transform="translate(${f1(h[0])} ${f1(h[1])}) rotate(${f1(s.irot || 0)})"><path d="M -4 -9 L 4 -9 Q 4 -2 0 -1 Q -4 -2 -4 -9 Z" fill="${GOLD}"/><line x1="0" y1="-1" x2="0" y2="4" stroke="${GOLD}" stroke-width="1.4"/><line x1="-2.5" y1="4" x2="2.5" y2="4" stroke="${GOLD}" stroke-width="1.4"/></g>`; }
    if (s.item === 'sword') { const h = p.ra[1]; g += `<g transform="translate(${f1(h[0])} ${f1(h[1])}) rotate(${f1(s.irot || 0)})"><line x1="0" y1="0" x2="0" y2="-38" stroke="#cfd6dc" stroke-width="2.6" stroke-linecap="round"/><line x1="-5" y1="-2" x2="5" y2="-2" stroke="${GOLD}" stroke-width="2"/></g>`; }
    if (s.item === 'dagger') { const h = p.ra[1]; g += `<g transform="translate(${f1(h[0])} ${f1(h[1])}) rotate(${f1(s.irot || 0)})"><path d="M -1.4 0 L 0 -17 L 1.4 0 Z" fill="#dfe6ea"/><line x1="-3.5" y1="0" x2="3.5" y2="0" stroke="${GOLD}" stroke-width="1.6"/></g>`; }
    const sy = 1 + .05 * sq, sx = 1 - .035 * sq, rot = s.rot ? ` rotate(${f1(s.rot)} 0 53)` : '', Y = s.y + bobY - hop * sc;
    const filt = sh ? '' : (ac.blur ? ` filter="url(#pp-blur${Math.round(ac.blur)})"` : ' filter="url(#pp-rim)"');
    return `<g transform="translate(${f1(s.x)} ${f1(Y)}) scale(${f1(fc * sc * sx * 1000) / 1000} ${f1(sc * sy * 1000) / 1000})${rot} translate(0 ${f1(53 * (1 - 1 / sy))})" opacity="${f1(s.op ?? 1)}"${filt}>${g}</g>`;
  }
  const LIFT = k => -(k - 1) * 53;
  function stretch(p, LK) { // longer legs + torso than the stick rig; hip stays at 0, feet stay on the ground
    const TK = 1.22, AK = 1.12, dy = LIFT(LK), sc = (q, kx, ky) => [q[0] * kx, q[1] * ky + dy];
    const neck = mul(p.neck, TK), sh = mul(p.sh, TK), head = add(neck, sub(p.head, p.neck));
    const arm = a => a.map(q => add(sh, mul(sub(q, p.sh), AK)));
    const o = { neck: [neck[0], neck[1] + dy], sh: [sh[0], sh[1] + dy], head: [head[0], head[1] + dy] };
    o.la = arm(p.la).map(q => [q[0], q[1] + dy]); o.ra = arm(p.ra).map(q => [q[0], q[1] + dy]);
    o.ll = p.ll.map(q => sc(q, 1.1, LK)); o.rl = p.rl.map(q => sc(q, 1.1, LK)); o.dy = dy; return o;
  }
  function shade(c) { // slightly darker far-side limbs
    const n = parseInt(c.slice(1), 16), k = .86;
    return '#' + [16, 8, 0].map(b => Math.round(((n >> b) & 255) * k).toString(16).padStart(2, '0')).join('');
  }

  function defs(spec) {
    const rim = spec.rim || '#ffbf6b';
    const blurs = [...new Set((spec.actors || []).filter(a => a.blur).map(a => Math.round(a.blur)))];
    return `<defs>
<radialGradient id="pp-head" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#f4ebe2"/><stop offset="1" stop-color="#d9cfd8"/></radialGradient>
<linearGradient id="pp-cloth" x1="0" x2="1"><stop offset="0" stop-color="#8f5f22"/><stop offset=".35" stop-color="#d9a446"/><stop offset=".62" stop-color="#ffe7a6"/><stop offset=".8" stop-color="#e5b257"/><stop offset="1" stop-color="#a06c27"/></linearGradient>
<radialGradient id="pp-aura"><stop offset="0" stop-color="#ffd36e" stop-opacity=".55"/><stop offset=".5" stop-color="#c58cff" stop-opacity=".18"/><stop offset="1" stop-color="#c58cff" stop-opacity="0"/></radialGradient>
<filter id="pp-rim" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="-1" dy="-.5" stdDeviation=".9" flood-color="${rim}" flood-opacity=".55"/><feDropShadow dx="1.5" dy="1.5" stdDeviation="2.5" flood-color="#0b0820" flood-opacity=".45"/></filter>
${blurs.map(b => `<filter id="pp-blur${b}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${b}"/></filter>`).join('')}
</defs>`;
  }

  // Scene: transparent SVG of the actors only (the set is a separate layer).
  function svg(spec, t) {
    const W = spec.w || 1080, H = spec.h || 1920;
    const acts = spec.actors || [], states = acts.map(a => actorState(a, t));
    const order = acts.map((a, i) => i).sort((i, j) => (acts[i].z ?? states[i].s.y) - (acts[j].z ?? states[j].s.y));
    let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">${defs(spec)}`;
    if (spec.cam) { const c = spec.cam, k = (c.k || [])[0] ? camAt(c.k, t) : c; s += `<g transform="translate(${W / 2} ${H / 2}) scale(${f1((k.z || 1) * 1000) / 1000}) translate(${f1(-(k.x ?? W / 2))} ${f1(-(k.y ?? H / 2))})">`; }
    order.forEach(i => { const st = states[i], a = acts[i];
      if (a.floorShadow !== false && (st.s.op ?? 1) > .01) { const fy = st.s.y + Math.max(st.p.ll[1][1], st.p.rl[1][1]) * st.sc; s += `<ellipse cx="${f1(st.s.x)}" cy="${f1(fy + 3)}" rx="${f1(24 * st.sc)}" ry="${f1(4 * st.sc)}" fill="#05030f" opacity="${f1(.35 * (st.s.op ?? 1))}"/>`; }
      s += drawPuppet(a, t, st, states); });
    if (spec.cam) s += '</g>';
    return s + '</svg>';
  }
  function camAt(K, t) {
    if (t <= K[0].t) return K[0]; if (t >= K[K.length - 1].t) return K[K.length - 1];
    let i = 0; while (K[i + 1].t < t) i++; const a = K[i], b = K[i + 1], u = _.eio((t - a.t) / (b.t - a.t));
    return { x: _.lerp(a.x, b.x, u), y: _.lerp(a.y, b.y, u), z: _.lerp(a.z, b.z, u) };
  }
  root.PUPPET = { svg, drawPuppet, mouthOpen };
})(typeof window !== 'undefined' ? window : globalThis);
