// stage.js — draws a Tier A Short as a pure function of t: plate + puppets + dust + overlays.
(function (root) {
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const eio = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const eo = x => 1 - Math.pow(1 - cl(x), 3);
  const hsh = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const win = (t, a, b, f = .3) => Math.min(cl((t - a) / f), cl((b - t) / f));
  const pop = (t, a) => { if (t < a) return 0; const u = t - a, w = 14; return 1 - Math.exp(-5 * u) * Math.cos(w * u); };
  const CLOCK = `<svg viewBox="-50 -50 100 100" class="dial"><circle r="44" fill="rgba(20,14,40,.55)" stroke="#e7b555" stroke-width="4"/>
    ${[...Array(12)].map((_, k) => { const a = k * Math.PI / 6; return `<line x1="${36 * Math.cos(a)}" y1="${36 * Math.sin(a)}" x2="${41 * Math.cos(a)}" y2="${41 * Math.sin(a)}" stroke="#e7b555" stroke-width="${k % 3 ? 2 : 4}"/>`; }).join('')}
    <line class="hand" x1="0" y1="6" x2="0" y2="-34" stroke="#fff4dc" stroke-width="4" stroke-linecap="round"/><circle r="5" fill="#e7b555"/></svg>`;

  function el(tag, cls, html = '') { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; }

  root.Stage = async function (host, D) {
    const imgs = {}, mk = k => { const i = el('img', 'plate'); i.src = `public/plates/${k}.png`; i.style.display = 'none'; imgs[k] = i; return i; };
    D.images.filter(k => !/_(mid|fg|floor)$/.test(k)).forEach(k => host.appendChild(mk(k)));   // far: walls, windows, ceiling (0.5x)
    D.images.filter(k => /_floor$/.test(k)).forEach(k => host.appendChild(mk(k)));        // floor + what stands on it (1:1 with the cast)
    const NS = 'http://www.w3.org/2000/svg', qaLayer = () => { const d = el('div', 'plate qa'); d.style.display = 'none'; d.innerHTML = `<svg viewBox="0 0 ${D.W} ${D.H}" xmlns="${NS}" style="width:100%;height:100%;display:block;overflow:visible"></svg>`; host.appendChild(d); return d; };
    const qaFloor = qaLayer();                                                            // QA: anchors pinned to the floor layer
    D.images.filter(k => /_mid$/.test(k)).forEach(k => host.appendChild(mk(k)));          // mid
    const qaMid = qaLayer();                                                              // QA: a dot pinned to the mid (prop) layer
    const pup = el('div', 'layer'); host.appendChild(pup);                                // characters + diegetic UI
    D.images.filter(k => /_fg$/.test(k)).forEach(k => host.appendChild(mk(k)));           // foreground framing
    await Promise.all(Object.values(imgs).map(i => i.decode()));
    const cv = el('canvas', 'layer'); cv.width = D.W; cv.height = D.H; host.appendChild(cv); const cx = cv.getContext('2d');
    const grade = el('div', 'layer grade'); host.appendChild(grade);
    const tint = el('div', 'layer tint'); host.appendChild(tint);
    const dip = el('div', 'layer dip'); host.appendChild(dip);
    const clock = el('div', 'clock', CLOCK + '<div class="ct"><b>PHILIP II</b><span>DIES · 336 BC</span><i>ONE YEAR LEFT</i></div>'); host.appendChild(clock);
    const hand = clock.querySelector('.hand');
    const cup = el('div', 'cup', '<svg viewBox="-10 -12 20 20"><path d="M -6 -10 L 6 -10 Q 6 -1 0 0 Q -6 -1 -6 -10 Z" fill="#e7b555"/><line x1="0" y1="0" x2="0" y2="6" stroke="#e7b555" stroke-width="2"/><line x1="-4" y1="6" x2="4" y2="6" stroke="#e7b555" stroke-width="2"/></svg>'); host.appendChild(cup);
    const title = el('div', 'title'); host.appendChild(title);
    const tag = el('div', 'tag'); host.appendChild(tag);
    const badge = el('div', 'badge'); host.appendChild(badge);
    const cap = el('div', 'cap'); host.appendChild(cap);
    const end = el('div', 'end', `<div class="l0">${D.end.l0}</div><div class="rule"></div><div class="l1">${D.end.l1}</div><div class="l2">${D.end.l2}</div>`); host.appendChild(end);
    let lastCap = -1, lastShot = -1;

    function dust(t, shot) {
      cx.clearRect(0, 0, D.W, D.H);
      const dim = shot.end ? .5 : 1;
      for (let i = 0; i < 9; i++) { // big soft bokeh orbs (foreground)
        const x = (hsh(i, 1) * D.W + t * (8 + 10 * hsh(i, 2))) % (D.W + 300) - 150, y = hsh(i, 3) * D.H + 30 * Math.sin(t * .3 + i);
        const r = 60 + 90 * hsh(i, 4), g = cx.createRadialGradient(x, y, 0, x, y, r);
        const a = (.05 + .07 * hsh(i, 5)) * dim * (.7 + .3 * Math.sin(t * .8 + i * 2));
        g.addColorStop(0, `rgba(255,190,110,${a})`); g.addColorStop(.75, `rgba(255,170,90,${a * .7})`); g.addColorStop(1, 'rgba(255,170,90,0)');
        cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
      }
      for (let i = 0; i < 70; i++) { // dust motes catching the light
        const sp = 6 + 14 * hsh(i, 7), x = (hsh(i, 8) * D.W + 25 * Math.sin(t * .4 + i)) % D.W, y = (hsh(i, 9) * D.H - t * sp + D.H * 10) % D.H;
        const a = (.25 + .5 * hsh(i, 10)) * (.5 + .5 * Math.sin(t * 1.3 + i)) * dim;
        cx.fillStyle = `rgba(255,226,170,${a})`; cx.beginPath(); cx.arc(x, y, 1 + 2.2 * hsh(i, 11), 0, 7); cx.fill();
      }
    }

    function render(t) {
      let si = D.shots.findIndex(s => t >= s.t0 && t < s.t1); if (si < 0) si = D.shots.length - 1;
      const S = D.shots[si], lt = t - S.t0, u = lt / (S.t1 - S.t0);
      // plate with a slow push and depth blur
      // 2.5D parallax: back wall 0.5x; floor, floor props and characters 1.0x (feet stay locked); foreground 1.2x.
      // Every layer shares one transform origin, so zooms never slide one layer against another.
      let z = S.z[0] + (S.z[1] - S.z[0]) * eio(u), px = S.pan[0] * eio(u), py = S.pan[1] * eio(u);
      if (S.camk) {   // word-locked camera keys (data/camera_briefs.md): {t, z, px, py} in shot-local seconds
        const K = S.camk; let i = 0; while (i < K.length - 1 && K[i + 1].t <= lt) i++;
        const a = K[i], b = K[Math.min(i + 1, K.length - 1)], q = b === a ? 0 : eio((lt - a.t) / (b.t - a.t));
        z = a.z + (b.z - a.z) * q; px = a.px + (b.px - a.px) * q; py = (a.py || 0) + ((b.py || 0) - (a.py || 0)) * q;
      }
      // never reveal a plate edge: the fastest layer present (fg 1.2x at 1.03 scale) bounds the pan
      const mx = S.layers.includes('fg') ? 1.2 : 1, zf = z * (mx > 1 ? 1.03 : 1);
      px = cl(px, -540 * (zf - 1) / mx, 540 * (zf - 1) / mx); py = cl(py, -864 * (zf - 1) / mx, 1056 * (zf - 1) / mx);
      const tf = m => `translate(${px * m}px,${py * m}px) scale(${z * (m > 1 ? 1.03 : 1)})`;
      const lay = (k, m, extra = '') => { const i = imgs[k]; if (!i) return; i.style.display = 'block'; i.style.transform = tf(m); i.style.filter = extra; };
      for (const k in imgs) imgs[k].style.display = 'none';
      lay(S.plate, .5, `blur(${S.blur}px) saturate(.8) brightness(.9)`);
      if (S.layers.includes('floor')) lay(S.plate + '_floor', 1, `blur(${S.blur}px) saturate(.8) brightness(.9)`);
      if (S.layers.includes('mid')) lay(S.plate + '_mid', 1, 'saturate(.8) brightness(.9)');
      if (S.layers.includes('fg')) lay(S.plate + '_fg', 1.2, 'blur(3px) saturate(.75) brightness(.75)');
      pup.style.transform = `translate(${px}px,${py}px) scale(${z})`;
      pup.innerHTML = S.actors.length ? PUPPET.svg({ w: D.W, h: D.H, actors: S.actors }, lt) : '';
      dust(t, S);
      // cut dip + hook flash
      const sinceCut = si > 0 ? lt : 9, toCut = S.t1 - t;
      dip.style.opacity = Math.max(cl(1 - sinceCut / .12) * .85, cl(1 - toCut / .06) * .5);
      if (S.flash != null && lt >= S.flash) { const k = lt - S.flash; tint.style.background = k < .08 ? '#fff' : S.tint; tint.style.opacity = k < .08 ? .9 : cl(.75 - k * .4); }
      else tint.style.opacity = 0;
      // fate clock
      const C = S.clock;
      if (C && lt >= C.t0) {
        const k = pop(lt, C.t0); let x = 790, y = 360, s = 1.25;
        if (C.who !== 'corner') {
          const a = S.actors.find(q => q.who === C.who), st = FIGURES._.actorState(a, lt);
          x = st.s.x; y = st.s.y - 122 * st.sc - 40 - 150; s = 1.6;
          // scene -> screen through the same camera as the cast, so the timer rides with its owner
          x = 540 + (x - 540) * z + px; y = 1056 + (y - 1056) * z + py;
        }
        clock.style.opacity = cl((lt - C.t0) / .2);
        clock.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${s * k})`;
        hand.setAttribute('transform', `rotate(${(lt - C.t0) * 120})`);
      } else clock.style.opacity = 0;
      // thrown cup
      if (S.cup && lt >= S.cup[0] && lt <= S.cup[1] + .05) {
        const q = cl((lt - S.cup[0]) / (S.cup[1] - S.cup[0])), [a, b] = [S.cup[2], S.cup[3]];
        const x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q - 160 * Math.sin(Math.PI * q);
        cup.style.opacity = 1; cup.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${q * 540}deg)`;
      } else cup.style.opacity = 0;
      // title card, tags, source badge
      const T = S.title; title.style.opacity = T ? win(lt, T[1], T[2], .25) : 0;
      if (T) { title.textContent = T[0]; title.style.letterSpacing = `${.3 + .06 * cl((lt - T[1]) / (T[2] - T[1]))}em`; }
      const G = S.tag; if (G) { tag.textContent = G[0]; const o = win(lt, G[1], G[2]); tag.style.opacity = o; tag.style.transform = `translateX(${(1 - eo((lt - G[1]) / .4)) * -40}px)`; } else tag.style.opacity = 0;
      const B = S.badge; if (B) { badge.innerHTML = `<em>SOURCE</em>${B[0]}`; badge.style.opacity = win(lt, B[1], B[2]); } else badge.style.opacity = 0;
      // captions
      const ci = D.caps.findIndex(c => t >= c.s && t < c.e);
      if (ci !== lastCap) { cap.className = 'cap ' + (ci >= 0 ? D.caps[ci].mode : ''); cap.textContent = ci >= 0 ? D.caps[ci].text : ''; lastCap = ci; }
      cap.style.opacity = ci >= 0 && !S.end ? 1 : 0;
      // end card
      end.style.opacity = S.end ? cl(lt / .6) : 0;
      if (S.end) end.style.transform = `scale(${1.05 - .05 * eo(lt / .8)})`;
      lastShot = si;
      if (root.QA) qa(root.QA, t, si, S, lt, tf);
    }

    // ---------- measurable QA modes (scripts/qa_capture.js) ----------
    // heads: head ovals only | mask: flat cast silhouettes | actors: cast with rim light on black | markers: foot-lock dots
    const anchors = {}; root.__qaLog = [];
    function qa(Q, t, si, S, lt, tf) {
      host.style.background = '#000';
      for (const e of [...Object.values(imgs), cv, grade, tint, dip, clock, cup, title, tag, badge, cap, end]) e.style.display = 'none';
      host.querySelectorAll('.plate:not(.qa)').forEach(e => e.style.display = 'none');
      pup.style.filter = Q === 'mask' ? 'brightness(0) invert(1)' : '';
      pup.style.mixBlendMode = Q === 'markers' ? 'lighten' : '';
      pup.innerHTML = S.actors.length ? PUPPET.svg({ w: D.W, h: D.H, actors: S.actors, qa: Q }, lt) : '';
      qaFloor.style.display = qaMid.style.display = Q === 'markers' ? 'block' : 'none';
      if (Q !== 'markers') return;
      const F = root.QA_FLOOR || { m: .5 };                    // which layer factor carries the floor
      qaFloor.style.transform = tf(F.m); qaMid.style.transform = tf(F.mid ?? .85);
      qaMid.style.display = S.layers.includes('mid') ? 'block' : 'none';
      const fsvg = qaFloor.firstChild, inv = fsvg.getScreenCTM().inverse();
      const toFloor = r => { const q = new DOMPoint(r.x + r.width / 2, r.y + r.height / 2).matrixTransform(inv); return [q.x, q.y]; };
      qaMid.firstChild.innerHTML = `<circle cx="540" cy="1650" r="6" fill="rgb(${250 - 20 * 8},0,0)"/>`;
      let dots = '';
      const anchor = (key, sig, pts) => { if (!anchors[key] || anchors[key].sig !== sig) anchors[key] = { sig, pts: pts() }; return anchors[key].pts; };
      if (S.layers.includes('mid')) {
        const [x, y] = anchor(si + '|mid', 'shot', () => [toFloor(qaMid.firstChild.firstChild.getBoundingClientRect())])[0];
        dots += `<circle cx="${x}" cy="${y}" r="6" fill="rgb(0,0,${250 - 20 * 8})"/>`;
        root.__qaLog.push({ t, shot: S.id, code: 8, planted: true });
      }
      S.actors.forEach((a, i) => {
        if (a.shadow) return;
        const st = FIGURES._.actorState(a, lt), s = st.s, A = s._a, B = s._b, V = st.V;
        const moving = st.amp > 0 || (B && s._u > 0 && s._u < 1 && (Math.abs(B.x - A.x) > .01 || Math.abs((B.y ?? A.y) - A.y) > .01));
        let j = -1; while (j + 1 < V.TR.length && V.TR[j + 1].ts <= lt) j++;
        const tr = V.TR[j], settling = j >= 0 && lt < tr.ts + tr.A + 3.32 * (tr.D - tr.A) + .05;   // spring (zeta .62) within 0.5% of rest
        const planted = !moving && !settling && (s.op ?? 1) > .5, key = si + '|' + i;
        for (const f of [0, 1]) root.__qaLog.push({ t, shot: S.id, code: i * 2 + f, planted });
        if (!planted) { delete anchors[key]; return; }
        const pts = anchor(key, `${j}|${s.x.toFixed(1)}|${s.y.toFixed(1)}`, () => [0, 1].map(f => {
          const c = pup.querySelectorAll('circle')[[...pup.querySelectorAll('circle')].findIndex(e => e.getAttribute('fill') === `rgb(0,${250 - 20 * (i * 2 + f)},0)`)];
          return toFloor(c.getBoundingClientRect());
        }));
        pts.forEach(([x, y], f) => dots += `<circle cx="${x}" cy="${y}" r="6" fill="rgb(0,0,${250 - 20 * (i * 2 + f)})"/>`);
      });
      fsvg.innerHTML = dots;
    }
    root.__stageRender = render;
    return { render };
  };
})(window);
