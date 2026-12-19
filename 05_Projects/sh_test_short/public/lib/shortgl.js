// shortgl.js — one WebGL2 context that draws a whole Short as a pure function of time t (seconds).
// Depth-parallax camera ported from the still-to-film skill's depthshot.js (MIT): Blender plate + depth map,
// character cut-outs projected by the same camera, motion blur by sub-frames, plus a film grade
// (warm lift, vignette, grain). Used unchanged by both the HyperFrames and the Remotion edit.
//
//   const r = ShortGL(canvas, shotsJson, imgs)   // imgs: { 'plates/p1_hall_wide': <img>, 'chars/vespera': <img>, ... }
//   r.render(t)
(function (root) {
  const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
  const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uPlate, uDepth;
uniform vec2 uV, uPar; uniform float uZ, uRoll, uPz, uDref, uAsp;
uniform vec4 uMouth, uEye0, uEye1; uniform float uOpen, uBlink, uT, uLife;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float ell(vec2 p, vec4 e){ vec2 q = (p - e.xy) / e.zw; return 1.0 - smoothstep(0.75, 1.0, length(q)); }
vec2 toI(vec2 v){ return vec2(v.x * uAsp, v.y); }
vec2 fromI(vec2 v){ return vec2(v.x / uAsp, v.y); }
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
vec2 bwd(vec2 p, float d){ return uV + fromI((rot(toI(p - 0.5), -uRoll) - uPar * (d - uDref)) / (uZ * (1.0 + uPz * (d - uDref)))); }
void main(){
  vec2 p = vec2(vUv.x, 1.0 - vUv.y);
  vec2 s = bwd(p, uDref);
  for (int i = 0; i < 14; i++) { float d = texture(uDepth, s).r; s = bwd(p, d); }
  float dep = texture(uDepth, s).r;
  // breathing: near (character) pixels rise and fall a touch
  s.y += sin(uT * 1.7) * 0.0012 * smoothstep(0.45, 0.8, dep) * uLife;
  vec3 cav = vec3(0.0); float cavA = 0.0;
  if (uMouth.z > 0.0) {                                   // jaw drop: below the lip line, sample from higher up
    vec2 m = uMouth.xy; float rx = uMouth.z, ry = uMouth.w;
    float below = smoothstep(m.y - ry * 0.2, m.y + ry * 0.4, s.y);
    float area = ell(s, vec4(m.x, m.y + ry * 1.2, rx * 1.5, ry * 3.0));
    s.y -= uOpen * ry * 2.6 * below * area;
    float gap = ell(s, vec4(m.x, m.y + ry * 0.5 * uOpen, rx * 0.62, ry * 1.1 * uOpen + 1e-4));
    cav = vec3(0.10, 0.035, 0.03); cavA = gap * smoothstep(0.05, 0.25, uOpen) * 0.8;
  }
  vec4 eyes[2]; eyes[0] = uEye0; eyes[1] = uEye1;
  float lash = 0.0;
  for (int k = 0; k < 2; k++) {                           // blink: fill the eye with lid skin from just above it
    vec4 e = eyes[k]; if (e.z <= 0.0) continue;
    float a = ell(s, vec4(e.x, e.y, e.z * 1.25, e.w * 1.9)) * uBlink;
    // closed lid: thin dark lash curve along the lower half of the eye
    float curve = e.y + e.w * 0.45 + e.w * 0.5 * pow((s.x - e.x) / e.z, 2.0);
    lash = max(lash, a * (1.0 - smoothstep(0.0, e.w * 0.22, abs(s.y - curve))));
    // lid skin sampled from between the eyeliner and the brow (skips the thick black liner)
    s.y = mix(s.y, e.y - e.w * 2.4 - (s.y - e.y) * 0.12, a);
  }
  vec3 c = texture(uPlate, s).rgb;
  c = mix(c, cav, cavA);
  c = mix(c, vec3(0.08, 0.05, 0.05), lash * 0.8);
  float l = dot(c, vec3(0.299, 0.587, 0.114));             // torch flicker on the brightest warm areas
  c *= 1.0 + uLife * 0.07 * (vn(vec2(uT * 9.0, s.x * 3.0)) - 0.5) * 2.0 * smoothstep(0.55, 0.85, l) * step(c.b, c.r);
  float sm = vn(s * vec2(3.0, 5.0) + vec2(uT * 0.04, -uT * 0.11)) * vn(s * 7.0 - uT * 0.07);   // drifting smoke, far away only
  c += uLife * vec3(0.10, 0.085, 0.07) * sm * (1.0 - smoothstep(0.25, 0.6, dep));
  o = vec4(c, 1.0);
}`;
  const SP_VERT = `#version 300 es
in vec2 aPos; uniform vec2 uC, uS; uniform float uR; out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; vec2 v = aPos * uS; float c = cos(uR), s = sin(uR);
  v = vec2(c * v.x - s * v.y, s * v.x + c * v.y); gl_Position = vec4(uC + v, 0.0, 1.0); }`;
  const SP_FRAG = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uA;
void main(){ vec4 t = texture(uTex, vec2(vUv.x, 1.0 - vUv.y)); o = vec4(t.rgb * t.a * uA, t.a * uA); }`;
  // accumulate sub-frames, then grade on the final pass
  const ACC_FRAG = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform float uA;
void main(){ o = vec4(texture(uT, vUv).rgb, uA); }`;
  const GRADE_FRAG = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform float uTime, uDim, uFade;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 c = texture(uT, vUv).rgb;
  c = mix(c, c * vec3(1.06, 0.98, 0.88), 0.6);                          // warm candle cast
  c = pow(c, vec3(1.05));                                                // a touch more contrast
  vec2 q = vUv - 0.5; q.x *= 0.5625;
  c *= mix(1.0, smoothstep(0.62, 0.18, length(q)), 0.55);                // vignette
  c += (h(vUv * 1000.0 + floor(uTime * 30.0) * 7.13) - 0.5) * 0.035;      // grain, changes per frame
  o = vec4(c * uDim * uFade, 1.0);
}`;

  function ShortGL(cv, data, imgs) {
    const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: true });
    if (!gl) throw new Error('ShortGL: WebGL2 unavailable');
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, v));
      gl.attachShader(p, mk(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); return p; };
    const P = prog(VERT, FRAG), S = prog(SP_VERT, SP_FRAG), A = prog(VERT, ACC_FRAG), G = prog(VERT, GRADE_FRAG);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const texCache = {};
    const tex = (key, mip) => {
      if (texCache[key]) return texCache[key];
      const img = imgs[key]; if (!img) throw new Error('ShortGL: missing image ' + key);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return (texCache[key] = { t, asp: img.naturalWidth / img.naturalHeight });
    };
    const fb = () => { const f = gl.createFramebuffer(), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { f, t }; };
    const SUBF = fb(), ACCF = fb();
    const asp = cv.width / cv.height;
    const quad = (p) => { gl.useProgram(p); const l = gl.getAttribLocation(p, 'aPos'); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); };
    const ease = (u) => u * u * (3 - 2 * u);
    const lerpCam = (a, b, u) => { const e = ease(u), c = {}; for (const k in a) c[k] = a[k] + (b[k] - a[k]) * e; return c; };

    // every shot (incl. the end card) as a list the renderer can look up by time
    const shots = data.shots.filter(s => s.plate).concat([{ ...data.endCard, a: { vx: .5, vy: .5, lz: .25, roll: 0, px: 0, py: 0, pz: 0 },
      b: { vx: .5, vy: .5, lz: .32, roll: 0, px: 0, py: 0, pz: .2 }, sprites: [], dref: .5, shake: 0, dim: 0.7 }]);
    shots.forEach(s => { tex(s.plate, true); tex(s.plate + '_depth', false); s.sprites.forEach(sp => tex('chars/' + sp.char, true)); });

    // Rhubarb mouth shapes -> how far the jaw opens (A/X closed ... D wide)
    const OPEN = { X: 0, A: 0, B: 0.25, C: 0.5, D: 0.9, E: 0.55, F: 0.3, G: 0.18, H: 0.45 };
    function mouthOpen(f, t) {
      if (!f.cues) return 0;
      const i = f.cues.findIndex(c => t >= c[0] && t < c[1]); if (i < 0) return 0;
      const c = f.cues[i], o = OPEN[c[2]] ?? 0, prev = i > 0 && f.cues[i - 1][1] >= c[0] - 0.01 ? (OPEN[f.cues[i - 1][2]] ?? 0) : 0;
      return prev + (o - prev) * Math.min(1, (t - c[0]) / 0.06);   // 2-frame ease between shapes
    }
    function blink(f, t, t0) {
      if (!f.eyes) return 0;
      const per = f.blinkEvery || 2.7, ph = ((t - t0 - (f.blinkOffset ?? 0.7)) % per + per) % per;
      return ph < 0.16 ? Math.sin(ph / 0.16 * Math.PI) : 0;
    }
    function drawShot(s, t) {
      const u = Math.min(1, Math.max(0, (t - s.t0) / s.dur));
      const c = lerpCam(s.a, s.b, u);
      if (s.shake) { c.vx += Math.sin(t * 37.0) * s.shake; c.vy += Math.sin(t * 29.0 + 1.3) * s.shake; }
      gl.viewport(0, 0, cv.width, cv.height);
      quad(P);
      const U = (n) => gl.getUniformLocation(P, n);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex(s.plate).t); gl.uniform1i(U('uPlate'), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex(s.plate + '_depth').t); gl.uniform1i(U('uDepth'), 1);
      gl.uniform2f(U('uV'), c.vx, c.vy); gl.uniform1f(U('uZ'), Math.exp(c.lz)); gl.uniform1f(U('uRoll'), c.roll * Math.PI / 180);
      gl.uniform2f(U('uPar'), c.px, c.py); gl.uniform1f(U('uPz'), c.pz); gl.uniform1f(U('uDref'), s.dref); gl.uniform1f(U('uAsp'), asp);
      const f = s.face || {};
      gl.uniform4fv(U('uMouth'), f.mouth || [0, 0, 0, 0]);
      gl.uniform4fv(U('uEye0'), (f.eyes && f.eyes[0]) || [0, 0, 0, 0]);
      gl.uniform4fv(U('uEye1'), (f.eyes && f.eyes[1]) || [0, 0, 0, 0]);
      gl.uniform1f(U('uOpen'), mouthOpen(f, t)); gl.uniform1f(U('uBlink'), blink(f, t, s.t0));
      gl.uniform1f(U('uT'), t); gl.uniform1f(U('uLife'), s.life ?? 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!s.sprites.length) return;
      quad(S);
      const US = (n) => gl.getUniformLocation(S, n);
      for (const sp of s.sprites) {
        const T = tex('chars/' + sp.char);
        const x = sp.x + sp.dx * ease(u), y = sp.y + sp.dy * ease(u), d = sp.d;
        const k = Math.exp(c.lz) * (1 + c.pz * (d - s.dref));
        let vx = (x - c.vx) * asp * k + c.px * (d - s.dref), vy = (y - c.vy) * k + c.py * (d - s.dref);
        const r = c.roll * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
        const qx = ((cs * vx - sn * vy) / asp) * 2, qy = -(sn * vx + cs * vy) * 2;
        const breathe = 1 + 0.006 * Math.sin(t * 2.1 + sp.x * 10);             // tiny idle so cards aren't frozen
        const hw = sp.size * k * breathe, hh = hw / T.asp * asp;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.t); gl.uniform1i(US('uTex'), 0);
        gl.uniform2f(US('uC'), qx, qy); gl.uniform2f(US('uS'), hw, hh); gl.uniform1f(US('uR'), -(sp.rot + c.roll) * Math.PI / 180);
        gl.uniform1f(US('uA'), 1);
        gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
      }
    }

    function render(t, opt = {}) {
      const s = shots.find(x => t >= x.t0 && t < x.t0 + x.dur);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!s) return false;                                    // e.g. the Blender hero video shot: canvas stays clear
      const sub = opt.sub ?? 4, shutter = opt.shutter ?? 1 / 60;
      gl.bindFramebuffer(gl.FRAMEBUFFER, ACCF.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      for (let k = 0; k < sub; k++) {
        const tt = Math.min(s.t0 + s.dur - 1e-3, Math.max(s.t0, t + (sub > 1 ? (k / (sub - 1) - 0.5) * shutter : 0)));
        gl.bindFramebuffer(gl.FRAMEBUFFER, SUBF.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); drawShot(s, tt);
        gl.bindFramebuffer(gl.FRAMEBUFFER, ACCF.f); quad(A);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, SUBF.t); gl.uniform1i(gl.getUniformLocation(A, 'uT'), 0);
        gl.uniform1f(gl.getUniformLocation(A, 'uA'), 1 / (k + 1));
        gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); quad(G);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ACCF.t); gl.uniform1i(gl.getUniformLocation(G, 'uT'), 0);
      gl.uniform1f(gl.getUniformLocation(G, 'uTime'), t);
      gl.uniform1f(gl.getUniformLocation(G, 'uDim'), s.dim ?? 1);
      // 4-frame dip from black on every cut, so cuts land softly without a crossfade
      const since = t - s.t0; gl.uniform1f(gl.getUniformLocation(G, 'uFade'), Math.min(1, 0.35 + since / 0.13));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    }
    return { render };
  }

  // helper: list every image the Short needs, so a host can load + decode them first
  ShortGL.imageKeys = (data) => {
    const k = new Set();
    data.shots.concat([data.endCard]).forEach(s => { if (!s.plate) return; k.add(s.plate); k.add(s.plate + '_depth');
      (s.sprites || []).forEach(sp => k.add('chars/' + sp.char)); });
    return [...k];
  };
  root.ShortGL = ShortGL;
})(typeof window !== 'undefined' ? window : globalThis);
