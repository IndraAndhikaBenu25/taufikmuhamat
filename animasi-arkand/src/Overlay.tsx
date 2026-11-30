import React from 'react';
import {AbsoluteFill} from 'remotion';
import {
  KEYWORDS, DURATION, STUMBLE, SLUMP, YAWN, SLOWMO_START, CTA_START, END_TITLE, EYES_SHUT, PEEK, PUSH1, PUSH2, SHELTER, WIPE, LIGHTNING, CLOSE_STRIKE,
  bump, flashAt, lidAt, range, smooth,
} from './timeline';
import {rand} from './toon';
import {NARASI, lineFrames} from './narasi';

const CAPTIONS = NARASI.filter((l) => l.caption !== false).map((l) => ({from: l.start, to: l.start + lineFrames(l), text: l.text.toUpperCase()}));

const LIME = '#C8F53A';
const INK = '#16121f';
const mono = "'JetBrains Mono', 'DejaVu Sans Mono', monospace";

// exhaustion blur applied to the 3D layer
export const blurAt = (f: number) => {
  let b = 0.35 + 0.45 * Math.max(0, Math.sin(f * 0.07));
  if (f < 100) b += 4 * (1 - range(f, 40, 100));
  b += 1.6 * bump(f, STUMBLE[0], STUMBLE[1] - 5, 4); // stumble
  b += 1.2 * bump(f, SLUMP[0], SLUMP[1], 10); // slump
  if (f > YAWN[1]) b += 5 * smooth(range(f, YAWN[1], EYES_SHUT)) * (0.7 + 0.3 * Math.sin(f * 0.2));
  if (f >= PEEK[0]) b = 1.4;
  return b;
};

const EpisodeCard: React.FC<{frame: number}> = ({frame}) => {
  const inT = smooth(range(frame, 50, 66)) * (1 - smooth(range(frame, END_TITLE - 10, END_TITLE)));
  const secs = 23 * 3600 + 47 * 60 + 12 + Math.floor(frame / 30);
  const hh = String(Math.floor(secs / 3600) % 24).padStart(2, '0');
  const mm = String(Math.floor(secs / 60) % 60).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  const dot = Math.floor(frame / 15) % 2 === 0;
  return (
    <div style={{position: 'absolute', left: 54, top: 120, opacity: inT, transform: `translateX(${(1 - inT) * -40}px)`,
      background: 'rgba(14,12,22,0.72)', borderLeft: '8px solid #e2384d', padding: '22px 30px 24px 26px', fontFamily: mono, color: '#f2f0ea', borderRadius: 6}}>
      <div style={{fontSize: 30, fontWeight: 700, letterSpacing: 3, display: 'flex', alignItems: 'center', gap: 14}}>
        <span style={{color: '#e2384d', opacity: dot ? 1 : 0.25}}>●</span> MALAM PERTAMA · POV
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
  const shake = frame >= LIGHTNING[CLOSE_STRIKE] && frame < LIGHTNING[CLOSE_STRIKE] + 20 ? Math.sin(frame * 3) * 8 : 0;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1240, display: 'flex', justifyContent: 'center', gap: Math.round(fs * 0.25),
      transform: `translateX(${shake}px) scale(${0.82 + pop * 0.18})`, opacity: pop}}>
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

// raindrops stuck on the "lens" (his eyes / the camera)
const LensDrops: React.FC<{frame: number}> = ({frame}) => {
  const drops: React.ReactNode[] = [];
  const wipeX = 1080 * (1 - range(frame, WIPE[0] + 4, WIPE[1] - 4)); // hand sweeps right -> left
  for (let i = 0; i < 150; i++) {
    const born = 95 + i * 10 + rand(i) * 8;
    if (born > SHELTER || frame < born) continue;
    const age = frame - born;
    const x0 = rand(i + 11) * 1080;
    const y0 = rand(i + 22) * 1700;
    const size = 16 + rand(i + 33) * 46;
    const slides = rand(i + 44) > 0.55;
    const y = y0 + (slides ? Math.pow(age, 1.6) * 0.25 * (size / 40) : age * 0.05);
    if (y > 1980) continue;
    // wiped away
    if (frame >= WIPE[0] + 4 && x0 > wipeX) continue;
    if (!slides && age > 330) continue;
    const appear = smooth(age / 4) * (slides ? 1 : 1 - smooth((age - 270) / 60));
    drops.push(
      <div key={i} style={{position: 'absolute', left: x0 - size / 2, top: y - size / 2, width: size, height: size * 1.12,
        borderRadius: '50% 50% 48% 48%', opacity: 0.75 * appear,
        background: 'radial-gradient(circle at 38% 30%, rgba(255,255,255,0.85) 0 8%, rgba(220,230,255,0.18) 20%, rgba(150,170,220,0.10) 55%, rgba(20,24,40,0.45) 78%, rgba(255,255,255,0.35) 92%, rgba(255,255,255,0) 100%)',
        backdropFilter: 'blur(3px) brightness(1.25)'}} />,
    );
    if (slides && age > 10) {
      drops.push(
        <div key={'t' + i} style={{position: 'absolute', left: x0 - size * 0.12, top: y0, width: size * 0.24, height: Math.max(0, y - y0),
          background: 'linear-gradient(rgba(200,215,255,0), rgba(200,215,255,0.22))', borderRadius: 20, opacity: appear}} />,
      );
    }
  }
  return <>{drops}</>;
};

// eyelids closing from top and bottom
const Eyelids: React.FC<{c: number}> = ({c}) => {
  if (c <= 0.001) return null;
  const h = c * 1020;
  return (
    <>
      <div style={{position: 'absolute', left: -200, right: -200, top: -60 - 1100 + h, height: 1100,
        background: '#050308', borderRadius: '0 0 50% 50% / 0 0 160px 160px', boxShadow: '0 30px 60px 30px rgba(5,3,8,0.9)'}} />
      <div style={{position: 'absolute', left: -200, right: -200, bottom: -60 - 1100 + h, height: 1100,
        background: '#050308', borderRadius: '50% 50% 0 0 / 160px 160px 0 0', boxShadow: '0 -30px 60px 30px rgba(5,3,8,0.9)'}} />
    </>
  );
};

const Icon: React.FC<{kind: 'like' | 'share' | 'komen'; color: string}> = ({kind, color}) => (
  <svg width="74" height="74" viewBox="0 0 24 24" fill={color} stroke={INK} strokeWidth={1.1} strokeLinejoin="round">
    {kind === 'like' ? (
      <path d="M2 10h4v11H2zM8 21V10l4.5-7.5c1.3 0 2.2 1.1 1.9 2.4L13.6 9H20c1.2 0 2.1 1.1 1.9 2.3l-1.4 7.8c-.2 1.1-1.1 1.9-2.2 1.9z" />
    ) : kind === 'share' ? (
      <path d="M14 3l8 8-8 8v-5c-6 0-9.5 2-12 6 1-6.5 4.5-11 12-12z" />
    ) : (
      <path d="M4 3h16c1.1 0 2 .9 2 2v10c0 1.1-.9 2-2 2H9l-5 4v-4c-1.1 0-2-.9-2-2V5c0-1.1.9-2 2-2z" />
    )}
  </svg>
);

const CallToAction: React.FC<{frame: number}> = ({frame}) => {
  const f = frame - CTA_START;
  if (f < 0) return null;
  const head = smooth(f / 12);
  const items: {k: 'like' | 'share' | 'komen'; label: string; at: number}[] = [
    {k: 'like', label: 'LIKE', at: 14},
    {k: 'share', label: 'SHARE', at: 26},
    {k: 'komen', label: 'KOMEN', at: 38},
  ];
  const tap = f - 66; // a finger taps LIKE
  const liked = tap > 4;
  const foot = smooth((f - 82) / 14);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #1c1430 0%, #07050c 75%)', opacity: smooth(f / 10)}}>
      <div style={{position: 'absolute', top: 520, left: 0, right: 0, textAlign: 'center', opacity: head, transform: `translateY(${(1 - head) * 30}px)`}}>
        <div style={{fontFamily: "'Inter', sans-serif", fontWeight: 900, fontSize: 92, color: '#fff', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill'}}>SUKA CERITANYA?</div>
      </div>
      <div style={{position: 'absolute', top: 760, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 46}}>
        {items.map((it) => {
          const t = f - it.at;
          const pop = t < 0 ? 0 : 1 + Math.sin(Math.min(1, t / 12) * Math.PI) * 0.18 * Math.exp(-t / 20);
          const on = it.k === 'like' && liked;
          const press = it.k === 'like' && tap >= 0 && tap < 8 ? 0.9 : 1;
          return (
            <div key={it.k} style={{opacity: t < 0 ? 0 : smooth(t / 6), transform: `scale(${pop * press})`, display: 'flex', alignItems: 'center', gap: 28,
              width: 600, height: 150, borderRadius: 80, padding: '0 50px', boxSizing: 'border-box',
              background: on ? LIME : 'rgba(255,255,255,0.06)', border: `6px solid ${LIME}`, boxShadow: on ? `0 0 60px ${LIME}` : 'none'}}>
              <Icon kind={it.k} color={on ? INK : LIME} />
              <span style={{fontFamily: "'Inter', sans-serif", fontWeight: 900, fontSize: 70, color: on ? INK : '#fff', letterSpacing: 4}}>{it.label}</span>
            </div>
          );
        })}
      </div>
      {tap > -10 && tap < 24 ? (
        <div style={{position: 'absolute', left: 640 - (1 - smooth((tap + 10) / 10)) * 120, top: 860 + (1 - smooth((tap + 10) / 10)) * 160,
          width: 70, height: 70, borderRadius: 40, background: 'rgba(255,255,255,0.85)', border: `6px solid ${INK}`,
          transform: `scale(${tap >= 0 && tap < 8 ? 0.8 : 1})`, opacity: 1 - smooth((tap - 14) / 10)}} />
      ) : null}
      <div style={{position: 'absolute', top: 1400, left: 0, right: 0, textAlign: 'center', opacity: foot, fontFamily: mono, fontWeight: 800,
        fontSize: 40, color: LIME, letterSpacing: 4}}>IKUTI KISAH ARKAND SELANJUTNYA!</div>
    </AbsoluteFill>
  );
};

const EndTitle: React.FC<{frame: number}> = ({frame}) => {
  const f = frame - END_TITLE;
  if (f < 0 || frame > CTA_START + 10) return null;
  const word = 'BERSAMBUNG...';
  const out = 1 - smooth((frame - (CTA_START - 30)) / 26);
  const sub = smooth((f - 70) / 20);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1300, textAlign: 'center', opacity: out, transform: `scale(${1 + Math.min(f, 200) * 0.0003})`}}>
      <div style={{fontFamily: "'Inter', sans-serif", fontWeight: 900, fontSize: 100, color: '#fff', letterSpacing: 2,
        WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill', whiteSpace: 'pre'}}>
        {word.split('').map((ch, i) => {
          const t = smooth((f - i * 5) / 12);
          return (
            <span key={i} style={{display: 'inline-block', opacity: t, transform: `translateY(${(1 - t) * 40}px)`, filter: `blur(${(1 - t) * 8}px)`}}>{ch}</span>
          );
        })}
      </div>
      <div style={{fontFamily: mono, fontSize: 38, color: LIME, marginTop: 22, letterSpacing: 6, fontWeight: 700, opacity: sub}}>APAKAH ITU... SANG PAMAN?</div>
    </div>
  );
};

export const Overlay: React.FC<{frame: number; sf: number}> = ({frame, sf}) => {
  const flash = flashAt(sf);
  const fadeOut = smooth(range(frame, DURATION - 14, DURATION - 1));
  // heartbeat vignette (tense moments)
  const tense = Math.max(bump(sf, PUSH1[0] - 20, PUSH2[1] + 30, 15), bump(sf, PEEK[0], PEEK[1] + 10, 6));
  const beat = Math.pow(Math.max(0, Math.sin(frame * (frame > SLOWMO_START ? 0.12 : 0.36))), 8);
  const vig = 0.72 + tense * (0.12 + beat * 0.16);
  const lid = lidAt(sf);
  const seed = frame % 50;
  // cinematic bars for the slow-motion
  const bars = smooth(range(frame, SLOWMO_START, SLOWMO_START + 20)) * (1 - smooth(range(frame, CTA_START - 10, CTA_START)));
  const black = smooth(range(frame, CTA_START - 24, CTA_START));
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {sf < SHELTER + 60 ? <LensDrops frame={sf} /> : null}
      {/* lightning wash */}
      <AbsoluteFill style={{background: '#e4eaff', opacity: flash * 0.3}} />
      {/* vignette + glow + red pulse */}
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) ${46 - tense * 6}%, rgba(5,4,14,${vig}) 100%)`}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(120,10,30,${tense * beat * 0.35}) 100%)`}} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 85% 8%, rgba(255,150,90,0.12), rgba(0,0,0,0) 40%)'}} />
      {/* film grain */}
      <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, opacity: 0.11, mixBlendMode: 'overlay'}}>
        <filter id={`g${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1080" height="1920" filter={`url(#g${seed})`} />
      </svg>
      <Eyelids c={lid} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 230 * bars, background: '#000'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 230 * bars, background: '#000'}} />
      {frame < END_TITLE ? <EpisodeCard frame={frame} /> : null}
      {frame < END_TITLE ? <Caption frame={frame} /> : null}
      <EndTitle frame={frame} />
      <AbsoluteFill style={{background: '#000', opacity: black * (1 - smooth(range(frame, CTA_START, CTA_START + 6)))}} />
      <CallToAction frame={frame} />
      <AbsoluteFill style={{background: '#000', opacity: fadeOut}} />
    </AbsoluteFill>
  );
};
