// The Remotion edit of S001. Same shot data and the same WebGL renderer (public/lib/shortgl.js) as the
// HyperFrames edit; captions, name tags and the end card are React instead of GSAP.
import React, { useEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, Easing } from 'remotion';
import '../../public/lib/shortgl.js';
import data from '../../data/shots.json';

declare global { interface Window { ShortGL: any } }
const fontCss = `
@font-face { font-family: 'Cinzel'; font-weight: 600; src: url('${staticFile('fonts/cinzel-600-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'Cinzel'; font-weight: 700; src: url('${staticFile('fonts/cinzel-700-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'Inter'; font-style: italic; font-weight: 500; src: url('${staticFile('fonts/inter-500-italic.woff2')}') format('woff2'); }
@font-face { font-family: 'Inter'; font-weight: 500; src: url('${staticFile('fonts/inter-500-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'Inter'; font-weight: 800; src: url('${staticFile('fonts/inter-800-normal.woff2')}') format('woff2'); }`;

const Stage: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [r, setR] = useState<any>(null);
  const [handle] = useState(() => delayRender('decode stills'));
  useEffect(() => {
    const keys: string[] = window.ShortGL.imageKeys(data), imgs: Record<string, HTMLImageElement> = {};
    keys.forEach(k => { const i = new Image(); i.src = staticFile(k + '.png'); imgs[k] = i; });
    Promise.all(keys.map(k => imgs[k].decode())).then(() => { setR(window.ShortGL(ref.current, data, imgs)); continueRender(handle); });
  }, [handle]);
  useEffect(() => { if (r) r.render(t); }, [r, t]);
  return <canvas ref={ref} width={data.width} height={data.height} style={{ position: 'absolute', inset: 0 }} />;
};

const Tag: React.FC<{ text: string; t: number; t0: number; dur: number }> = ({ text, t, t0, dur }) => {
  const a = t0 + 0.25, b = t0 + Math.min(dur, 2.4) - 0.3;
  const o = interpolate(t, [a, a + 0.35, b, b + 0.3], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const x = interpolate(t, [a, a + 0.35], [-30, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
  return <div style={{ position: 'absolute', left: 70, top: 300, opacity: o, transform: `translateX(${x}px)`, padding: '14px 26px 14px 22px',
    borderLeft: '4px solid #D4AF37', background: 'linear-gradient(90deg, rgba(13,15,18,.85), rgba(13,15,18,0))', color: '#EAE3D2',
    font: '600 34px/1.2 Cinzel, serif', letterSpacing: '.08em', textTransform: 'uppercase' }}>{text}</div>;
};

const Caption: React.FC<{ t: number }> = ({ t }) => {
  const c = data.captions.find(x => t >= x.s && t < x.e + 0.05);
  if (!c) return null;
  const mono = c.mode === 'monologue';
  return <div style={{ position: 'absolute', left: 60, right: 60, bottom: 420, textAlign: 'center', fontSize: 58, lineHeight: 1.2,
    fontFamily: 'Inter, sans-serif', fontStyle: mono ? 'italic' : 'normal', fontWeight: mono ? 500 : 800, color: mono ? '#EAE3D2' : '#fff',
    textShadow: '0 3px 10px rgba(0,0,0,.9), 0 0 2px #000' }}>
    {c.words.map((w, i) => { const on = t >= w.s;
      return <span key={i} style={{ opacity: on ? 1 : 0.55, color: on && !mono ? '#F3D77A' : undefined }}>{w.w} </span>; })}
  </div>;
};

const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const e = data.endCard;
  const o = interpolate(t, [e.t0, e.t0 + 0.6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const s = interpolate(t, [e.t0, e.t0 + 0.6], [1.06, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return <AbsoluteFill style={{ opacity: o, transform: `scale(${s})`, alignItems: 'center', justifyContent: 'center', gap: 26, color: '#EAE3D2', textAlign: 'center' }}>
    <div style={{ font: '700 92px/1 Cinzel, serif', letterSpacing: '.1em', color: '#D4AF37' }}>{e.lines[0]}</div>
    <div style={{ font: '600 40px/1 Cinzel, serif', letterSpacing: '.14em' }}>{e.lines[1]}</div>
    <div style={{ marginTop: 40, font: '800 42px/1 Inter, sans-serif', padding: '18px 40px', border: '2px solid #D4AF37', borderRadius: 60 }}>{e.lines[2]}</div>
  </AbsoluteFill>;
};

export const Short: React.FC = () => {
  const t = useCurrentFrame() / data.fps;
  return <AbsoluteFill style={{ background: '#000' }}>
    <style>{fontCss}</style>
    <Stage t={t} />
    {data.shots.filter(s => s.tag).map((s, i) => <Tag key={i} text={s.tag as string} t={t} t0={s.t0} dur={s.dur} />)}
    <Caption t={t} />
    <EndCard t={t} />
    <Audio src={staticFile(data.audio)} />
  </AbsoluteFill>;
};
