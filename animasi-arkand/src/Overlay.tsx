import React from 'react';
import {AbsoluteFill} from 'remotion';
import {CAPTIONS, KEYWORDS, flashAt, range, smooth, DURATION} from './timeline';

const LIME = '#C8F53A';
const INK = '#16121f';
const mono = "'JetBrains Mono', 'DejaVu Sans Mono', monospace";

const EpisodeCard: React.FC<{frame: number}> = ({frame}) => {
  const inT = smooth(range(frame, 6, 22));
  const secs = 23 * 3600 + 47 * 60 + 12 + Math.floor(frame / 30);
  const hh = String(Math.floor(secs / 3600) % 24).padStart(2, '0');
  const mm = String(Math.floor(secs / 60) % 60).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  const dot = Math.floor(frame / 15) % 2 === 0;
  return (
    <div style={{position: 'absolute', left: 54, top: 120, opacity: inT, transform: `translateX(${(1 - inT) * -40}px)`,
      background: 'rgba(14,12,22,0.72)', borderLeft: '8px solid #e2384d', padding: '22px 30px 24px 26px', fontFamily: mono, color: '#f2f0ea', borderRadius: 6}}>
      <div style={{fontSize: 30, fontWeight: 700, letterSpacing: 3, display: 'flex', alignItems: 'center', gap: 14}}>
        <span style={{color: '#e2384d', opacity: dot ? 1 : 0.25}}>●</span> MALAM PERTAMA
      </div>
      <div style={{fontSize: 46, fontWeight: 800, marginTop: 6, letterSpacing: 2}}>{hh}:{mm}:{ss}</div>
      <div style={{fontSize: 26, fontWeight: 600, marginTop: 8, color: '#bfbccb', letterSpacing: 2}}>ARKAND - EPISODE 1</div>
    </div>
  );
};

const Caption: React.FC<{frame: number}> = ({frame}) => {
  const cap = CAPTIONS.find((c) => frame >= c.from && frame < c.to);
  if (!cap) return null;
  const words = cap.text.split(' ');
  const chunks: string[][] = [];
  for (let i = 0; i < words.length; i += 2) chunks.push(words.slice(i, i + 2));
  const per = (cap.to - cap.from) / chunks.length;
  const idx = Math.min(chunks.length - 1, Math.floor((frame - cap.from) / per));
  const local = frame - cap.from - idx * per;
  const pop = smooth(local / 5);
  const len = chunks[idx].join(' ').length;
  const fs = Math.min(104, Math.floor(1560 / Math.max(1, len)));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1240, display: 'flex', justifyContent: 'center', gap: Math.round(fs * 0.25),
      transform: `scale(${0.82 + pop * 0.18})`, opacity: pop}}>
      {chunks[idx].map((w, i) => {
        const key = KEYWORDS.includes(w.replace(/[^A-Z-]/g, ''));
        return (
          <span key={i} style={{fontFamily: "'Inter', sans-serif", fontWeight: 900, fontSize: fs, letterSpacing: 1,
            color: key ? LIME : '#ffffff', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill',
            textShadow: '0 8px 0 rgba(0,0,0,0.45)'}}>{w}</span>
        );
      })}
    </div>
  );
};

export const Overlay: React.FC<{frame: number}> = ({frame}) => {
  const flash = flashAt(frame);
  const end = smooth(range(frame, 1058, 1078));
  const fadeIn = 1 - smooth(range(frame, 0, 18));
  const fadeOut = smooth(range(frame, DURATION - 14, DURATION - 1));
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {/* lightning wash */}
      <AbsoluteFill style={{background: '#dfe6ff', opacity: flash * 0.28}} />
      {/* vignette + pink glow */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 48%, rgba(5,4,14,0.75) 100%)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 85% 8%, rgba(255,90,170,0.16), rgba(0,0,0,0) 40%)'}} />
      <EpisodeCard frame={frame} />
      {frame < 1050 ? <Caption frame={frame} /> : null}
      {end > 0 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', opacity: end,
          transform: `translateY(${(1 - end) * 30}px)`}}>
          <div style={{fontFamily: "'Inter', sans-serif", fontWeight: 900, fontSize: 122, color: '#fff', letterSpacing: 4,
            WebkitTextStroke: `16px ${INK}`, paintOrder: 'stroke fill'}}>BERSAMBUNG...</div>
          <div style={{fontFamily: mono, fontSize: 34, color: LIME, marginTop: 18, letterSpacing: 6, fontWeight: 700}}>SIAPA YANG MENYALAKAN LENTERA ITU?</div>
        </div>
      ) : null}
      <AbsoluteFill style={{background: '#000', opacity: Math.max(fadeIn, fadeOut)}} />
    </AbsoluteFill>
  );
};
