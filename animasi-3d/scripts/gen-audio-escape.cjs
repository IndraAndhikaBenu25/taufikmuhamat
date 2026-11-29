// Sound for acts 1-2 of "TerdamparFull" -> public/escape.wav (42 s). Times mirror src/escape/Escape.tsx.
const path = require('path');
const E = path.join(__dirname, 'engine');
const { SR, Bus, reverb } = require(E + '/audio/dsp');
const I = require(E + '/audio/instruments');
const MIX = require(E + '/audio/mix');
const { m, makeClock } = require(E + '/music');

const f = (n) => n / 30, DURATION = 42;
const A = { corridor: 150, door: 455, hangar: 480, blast: 620, end: 690 };
const P0 = 690; const P = { space: 110, hit: 235, entry: 300, clouds: 400, pull: 505, impact: 562 };
const pf = (n) => f(P0 + n);
const clock = makeClock({ bpm: 140, offset: 0 });
const { T, BEAT } = clock;
const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const music = bus(), drums = bus(), fx = bus(), amb = bus(), verb = bus();

// epic, driving score: strings ostinato + brass + toms (D minor)
const roots = ['D2', 'D2', 'A#1', 'C2', 'D2', 'D2', 'A#1', 'A1'];
const nBars = Math.floor(f(P0 + P.impact) / (4 * BEAT));
for (let b = 0; b < nBars; b++) {
  const r = m(roots[b % roots.length]);
  for (let s = 0; s < 8; s++) { const x = I.pizz(r + 24 + [0, 0, 7, 0, 12, 0, 7, 3][s]); music.addMono(x, T(b) + s * BEAT / 2, 0.16); }
  const st = I.strings(r + 12, 4 * BEAT * 0.95, { attack: 0.1, release: 0.4, bright: 0.7 }); music.addStereo(st.L, st.R, T(b), 0.08);
  if (b % 2 === 0) { const br = I.brassNote(r + 12, 1.2, { stab: true }); music.addStereo(br.L, br.R, T(b), 0.16); }
  for (let s = 0; s < 8; s++) if ([0, 3, 4, 6].includes(s)) drums.addMono(I.tom(s === 0 ? 85 : 120, 0.22), T(b) + s * BEAT / 2, s === 0 ? 0.6 : 0.35);
  drums.addMono(I.snare({ tone: 0.3, decay: 0.12 }), T(b, 1), 0.25); drums.addMono(I.snare({ tone: 0.3, decay: 0.12 }), T(b, 3), 0.25);
}
// ---- act 1 ----
for (let i = 0; i < 14; i++) { const t = f(6 + i * 10); fx.addMono(I.pulse(m(i % 3 ? 'A5' : 'E6'), 0.25, { slide: -24, decay: 6 }), t, 0.12, i % 2 ? 0.4 : -0.4); if (i % 3 !== 0) fx.addMono(I.subBoom(0.8), t + 0.12, 0.3); }
// siren in the corridor
const siren = new Float32Array(Math.floor(f(A.hangar - A.corridor) * SR));
let ph = 0; for (let i = 0; i < siren.length; i++) { const t = i / SR; const fr = 650 + 250 * Math.sin(2 * Math.PI * 0.55 * t); ph += 2 * Math.PI * fr / SR; siren[i] = Math.sin(ph) * 0.25; }
amb.addMono(siren, f(A.corridor), 0.35);
for (let fr = A.corridor; fr < 640; fr += 7) fx.addMono(I.thud(140, 0.03), f(fr), 0.35, (fr / 7) % 2 ? 0.2 : -0.2); // footsteps
fx.addMono(I.subBoom(1.4), f(298), 0.6); fx.addMono(I.thud(60, 0.15), f(298), 0.7);
fx.addMono(I.noiseSweep(f(A.door - 400), 3000, 800, { q: 2, pink: true }), f(400), 0.15); // door hiss
fx.addMono(I.thwack(), f(A.door + 10), 0.5);
fx.addMono(I.subBoom(1.6), f(A.blast), 0.7); fx.addMono(I.crash(9), f(A.blast), 0.3);
fx.addMono(I.noiseSweep(1.4, 200, 2500, { q: 0.8, pink: true, shape: (x) => x * x }), f(640), 0.4); // engine spin-up
// ---- act 2 ----
amb.addMono(I.noiseSweep(f(P.impact), 70, 160, { q: 0.4, pink: true }), pf(0), 0.6); // engine roar
fx.addMono(I.noiseSweep(1.2, 400, 7000, { q: 1, pink: true, shape: (x) => x * x }), pf(P.space) - 1.1, 0.45);
for (const t of [130, 158, 176, 205, 222]) fx.addMono(I.pulse(m('D6'), 0.3, { slide: -30, decay: 5 }), pf(t), 0.14);
for (const t of [150, 195]) fx.addMono(I.noiseSweep(0.6, 800, 3000, { q: 1.2, pink: true, shape: (x) => Math.sin(Math.PI * x) }), pf(t), 0.3);
fx.addMono(I.thud(55, 0.2), pf(P.hit), 1.0); fx.addMono(I.subBoom(1.4), pf(P.hit), 0.6); fx.addMono(I.crash(4), pf(P.hit), 0.3);
for (let t = pf(P.hit) + 0.3; t < pf(P.impact); t += 0.42) fx.addMono(I.bell(1046, 0.12, 1.5, 2), t, 0.12); // warning beeps
amb.addMono(I.noiseSweep(f(P.clouds - P.entry), 120, 900, { q: 0.5, pink: true, shape: (x) => Math.sin(Math.PI * x) }), pf(P.entry), 0.8); // re-entry
amb.addMono(I.noiseSweep(f(P.impact - P.clouds), 300, 1800, { q: 0.6, pink: true, shape: (x) => x }), pf(P.clouds), 0.6); // air rushing
for (let i = 0; i < 12; i++) fx.addMono(I.bell(1400, 0.06, 1, 2), pf(P.pull) + i * 0.16, 0.1);
fx.addMono(I.thud(40, 0.3), pf(P.impact), 1.0); fx.addMono(I.subBoom(2.0), pf(P.impact), 0.9); fx.addMono(I.crash(5), pf(P.impact), 0.4);

MIX.gate(music, f(A.door) - 0.05, f(A.door) + 0.45); // a held breath at the door
MIX.gate(music, pf(P.impact), DURATION); MIX.gate(drums, pf(P.impact), DURATION); MIX.gate(amb, pf(P.impact) + 0.05, DURATION);
const stems = { music, drums, fx, amb, verb: reverb(verb, { room: 0.8 }) };
const mix = MIX.mixdown(stems, { music: 1.3, drums: 0.9, fx: 1.0, amb: 0.9, verb: 1 });
MIX.highpass(mix, 24);
const M = MIX.master(mix, 0.8, undefined, { lufs: -14 });
MIX.writeWav(path.join(__dirname, '..', 'public', 'escape.wav'), mix);
console.log('wrote public/escape.wav', M.lufs.toFixed(1), 'LUFS');
