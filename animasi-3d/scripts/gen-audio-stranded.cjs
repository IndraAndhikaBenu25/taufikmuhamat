// Soundtrack for "TerdamparPart1" -> public/stranded.wav. Times mirror src/stranded/Stranded.tsx (30 fps).
const path = require('path');
const E = path.join(__dirname, 'engine');
const { SR, Bus, reverb, pingpong } = require(E + '/audio/dsp');
const I = require(E + '/audio/instruments');
const MIX = require(E + '/audio/mix');
const { m, makeClock } = require(E + '/music');

const f = (n) => n / 30, DURATION = 22;
const S = { sit: 110, pan: 170, radio: 230, sky: 360, rustle: 450, pop: 505, rock: 560, eyes: 600, end: 640 };
const SOS = 305;
const clock = makeClock({ bpm: 90, offset: 0 });
const { T, BEAT } = clock;
const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const amb = bus(), music = bus(), drums = bus(), fx = bus(), verb = bus(), dly = bus();

// wind over the field (soft, all the way)
for (let i = 0; i < 9; i++) amb.addMono(I.noiseSweep(3.4, 250 + (i % 3) * 90, 650, { q: 0.5, pink: true, shape: (x) => Math.sin(Math.PI * x) }), i * 2.5, 0.25, i % 2 ? 0.5 : -0.5);
// ringing ears while waking up
const ring = new Float32Array(Math.floor(3.5 * SR));
for (let i = 0; i < ring.length; i++) { const t = i / SR; ring[i] = Math.sin(2 * Math.PI * 3800 * t) * 0.12 * Math.exp(-t * 0.9); }
fx.addMono(ring, 0, 0.5);
// a fire crackle near the pod while we look at it
for (let i = 0; i < 40; i++) { const t = f(S.sit + 25) + i * 0.07 + (i % 3) * 0.013; if (t > f(S.radio)) break; fx.addMono(I.woodTick(2.5 + (i % 4) * 0.4), t, 0.08, -0.5); }
// music: lonely, wide strings + music box; it warms up when the SOS goes out; tense at the end
const prog = [[0, ['A2', 'E3', 'C4']], [1, ['F2', 'C3', 'A3']], [2, ['D2', 'A2', 'F3']], [3, ['E2', 'B2', 'G#3']],
  [4, ['F2', 'C3', 'A3', 'E4']], [5, ['C3', 'G3', 'E4']], [6, ['D2', 'A2', 'F3', 'C4']], [7, ['A2', 'E3', 'C4', 'B4']]];
for (const [b, notes] of prog) for (const n of notes) { const s = I.strings(m(n), 2.9, { attack: 0.8, release: 1.2 }); music.addStereo(s.L, s.R, T(b), 0.07); }
const mel = ['E5', 'C5', 'A4', 'B4', 'C5', 'E5', 'D5', 'B4'];
for (let i = 0; i < 24; i++) { const t = f(SOS) + i * BEAT; if (t > f(S.rustle)) break; const x = I.musicBox(m(mel[i % mel.length])); music.addMono(x, t, 0.1); dly.addMono(x, t, 0.05); verb.addMono(x, t, 0.1); }
// radio: static bursts, then morse SOS beeps ( ... --- ... )
for (let i = 0; i < 10; i++) fx.addMono(I.noiseSweep(0.18, 2500, 2500, { q: 0.4, pink: false }), f(S.radio + 8) + i * 0.27, 0.12);
let t = f(SOS) - 0.05;
for (const sym of '...---...') { const len = sym === '.' ? 0.08 : 0.22; const b = new Float32Array(Math.floor(len * SR)); for (let i = 0; i < b.length; i++) b[i] = Math.sin(2 * Math.PI * 1200 * i / SR) * 0.4 * Math.min(1, i / 200, (b.length - i) / 200); fx.addMono(b, t, 0.35); t += len + 0.06; }
fx.addMono(I.tvClick(), f(SOS) - 0.2, 0.4);
[0, 1, 2].forEach((i) => fx.addMono(I.ting(m(['E5', 'A5', 'C#6'][i])), t + 0.05 + i * 0.1, 0.25));
// sky reveal swell
fx.addMono(I.noiseSweep(1.6, 300, 6000, { q: 0.8, pink: true, shape: (x) => x * x }), f(S.sky) - 0.4, 0.12);
// rustling in the field, getting closer
for (let i = 0; i < 16; i++) fx.addMono(I.noiseSweep(0.12, 3000, 1800, { q: 0.6, pink: true }), f(S.rustle + 4) + i * 0.15 + (i % 2) * 0.04, 0.06 + i * 0.012, 0.3);
drums.addMono(I.heartbeat(), f(S.rustle + 10), 0.4); drums.addMono(I.heartbeat(), f(S.rustle + 34), 0.45); drums.addMono(I.heartbeat(), f(S.rustle + 56), 0.5);
fx.addMono(I.pop(1.3), f(S.pop), 0.55); fx.addMono(I.boing(), f(S.pop) + 0.05, 0.2);
// the boulder: low rumble, then a stone "blink" + sting
fx.addMono(I.noiseSweep(f(S.eyes - S.rock), 40, 90, { q: 0.5, pink: true }), f(S.rock), 0.4);
fx.addMono(I.thud(45, 0.18), f(S.eyes), 0.9); fx.addMono(I.subBoom(1.4), f(S.eyes), 0.5);
for (const x of [m('A1'), m('A#1')]) { const s = I.brassNote(x + 12, 1.4, { stab: true, bright: 0.8 }); fx.addStereo(s.L, s.R, f(S.end), 0.3); verb.addStereo(s.L, s.R, f(S.end), 0.2); }

MIX.gate(music, f(S.rock), f(S.end)); // the music drops out when the rock moves
const stems = { amb, music, drums, fx, verb: reverb(verb, { room: 0.9, damp: 0.25 }), dly: pingpong(dly, BEAT * 0.75, 0.4, 3500) };
const mix = MIX.mixdown(stems, { amb: 1.0, music: 1.5, drums: 0.9, fx: 1.1, verb: 1, dly: 1 });
MIX.highpass(mix, 24);
MIX.fadeOut(mix, DURATION - 1.2, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: -14 });
MIX.writeWav(path.join(__dirname, '..', 'public', 'stranded.wav'), mix);
console.log('wrote public/stranded.wav', M.lufs.toFixed(1), 'LUFS');
