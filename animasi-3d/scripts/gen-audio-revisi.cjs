// Full soundtrack for "TerdamparRevisi" -> public/revisi.wav
// Score + dramatic layered SFX + (if present) the narrator/character voices from public/vo/*.wav,
// placed by src/revisi/vo.json, with the music and effects ducked under every line.
const fs = require('fs');
const path = require('path');
const E = path.join(__dirname, 'engine');
const { SR, Bus, reverb, pingpong } = require(E + '/audio/dsp');
const I = require(E + '/audio/instruments');
const MIX = require(E + '/audio/mix');
const { m, makeClock } = require(E + '/music');
const VO = require('../src/revisi/vo.json');

const FPS = 30, DURATION = VO.acts.end / FPS + 0.2;
const g = (fr) => fr / FPS; // global frame -> seconds
const P0 = VO.acts.pilot, L0 = VO.acts.land, T0 = VO.acts.trans;
const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const music = bus(), drums = bus(), sfx = bus(), amb = bus(), verb = bus(), dly = bus(), voice = bus();
const rnd = (i) => { const x = Math.sin(i * 127.1 + 7.7) * 43758.5453; return x - Math.floor(x); };

// ---------- sound design helpers ----------
const tone = (len, fn) => { const b = new Float32Array(Math.floor(len * SR)); for (let i = 0; i < b.length; i++) b[i] = fn(i / SR, i / b.length); return b; };
function impact(t, size = 1, pan = 0) {
  sfx.addMono(I.thud(42 + 20 / size, 0.18 * size), t, 0.9 * Math.min(1.2, size), pan);
  sfx.addMono(I.subBoom(1.2 + size), t, 0.55 * size);
  sfx.addMono(I.crash(Math.round(t * 10)), t, 0.22 * size, pan);
  sfx.addMono(I.noiseSweep(0.5 + size * 0.4, 7000, 180, { q: 0.7, pink: true }), t, 0.35 * size, pan);
  verb.addMono(I.thud(50, 0.2), t, 0.4 * size);
  for (let k = 0; k < 6 * size; k++) sfx.addMono(I.woodTick(1.4 + rnd(t * 10 + k) * 2), t + 0.15 + rnd(k + t) * 0.9, 0.12, rnd(k) * 2 - 1); // debris
}
function braam(t, root = 'D2', len = 2.4) {
  for (const x of [m(root), m(root) + 12, m(root) + 7]) { const b = I.brassNote(x, len, { stab: false, bright: 0.9 }); music.addStereo(b.L, b.R, t, 0.22); verb.addStereo(b.L, b.R, t, 0.12); }
  sfx.addMono(I.subBoom(len), t, 0.5);
}
function groan(t, len = 2.2, f0 = 90) {
  sfx.addMono(tone(len, (s, u) => Math.tanh(3 * (Math.sin(2 * Math.PI * (f0 - 30 * u) * s + 2 * Math.sin(2 * Math.PI * 3.1 * s)) * 0.6 + Math.sin(2 * Math.PI * (f0 * 1.5 - 40 * u) * s) * 0.3)) * Math.sin(Math.PI * u) * 0.5), t, 0.45);
}
function klaxon(t0, t1) {
  const b = tone(t1 - t0, (s) => Math.sign(Math.sin(2 * Math.PI * (Math.floor(s / 0.45) % 2 ? 460 : 620) * s)) * 0.18 * (s % 0.45 < 0.38 ? 1 : 0));
  amb.addMono(b, t0, 0.55);
}
function breathing(t0, t1, rate = 1.1) {
  for (let t = t0; t < t1; t += rate) { amb.addMono(I.noiseSweep(rate * 0.45, 900, 1500, { q: 1.2, pink: true, shape: (x) => Math.sin(Math.PI * x) }), t, 0.12); amb.addMono(I.noiseSweep(rate * 0.4, 1300, 700, { q: 1.2, pink: true, shape: (x) => Math.sin(Math.PI * x) }), t + rate * 0.5, 0.1); }
}
const tinnitus = (t, len) => sfx.addMono(tone(len, (s, u) => Math.sin(2 * Math.PI * 3900 * s) * 0.12 * (1 - u)), t, 0.6);
const laser = (t, pan = 0) => sfx.addMono(I.pulse(m(rnd(t) > 0.5 ? 'E6' : 'A5'), 0.32, { slide: -30, decay: 6 }), t, 0.14, pan);

// ---------- ACT 1: the mothership (0 - 780) ----------
// calm cruise: a deep space drone + soft strings
for (const [n, at] of [['D2', 0], ['A2', 0], ['F3', 1.5], ['E3', 3.5]]) { const s = I.strings(m(n), 6, { attack: 1.2, release: 1.5 }); music.addStereo(s.L, s.R, at, 0.07); }
amb.addMono(tone(6, (s) => Math.sin(2 * Math.PI * 41 * s) * 0.3 + Math.sin(2 * Math.PI * 61.5 * s) * 0.15), 0, 0.5);
// "mereka tidak sendirian": the enemy drops out of hyperspace
sfx.addMono(I.noiseSweep(1.0, 200, 9000, { q: 1, pink: true, shape: (x) => x * x * x }), g(160) - 0.8, 0.35);
braam(g(168), 'D2', 2.6);
for (let i = 0; i < 12; i++) { const t = g(180 + i * 5); laser(t, i % 2 ? 0.5 : -0.5); if (i % 3 !== 0) impact(t + 0.12, 0.6, i % 2 ? -0.4 : 0.4); }
// corridor: klaxon, boots on metal, breathing, groans, the big blast, the door
klaxon(g(240), g(560));
for (let fr = 240; fr < 720; fr += 7) { sfx.addMono(I.thud(120, 0.035), g(fr), 0.4, (fr / 7) % 2 ? 0.2 : -0.2); sfx.addMono(I.bell(2400 + rnd(fr) * 600, 0.03, 0.5, 2.3), g(fr), 0.04); }
breathing(g(240), g(780), 0.9);
groan(g(300), 2.4, 85); groan(g(470), 2.0, 70);
impact(g(390), 1.6, -0.3);
sfx.addMono(I.noiseSweep(g(545 - 470), 3500, 700, { q: 2, pink: true }), g(470), 0.2);
sfx.addMono(I.thud(60, 0.25), g(555), 0.9); sfx.addMono(I.bell(180, 0.6, 3, 1.41), g(555), 0.25); // the door slams
// hangar
impact(g(700), 2.0, -0.5); groan(g(705), 2.6, 60);
sfx.addMono(I.noiseSweep(2.0, 150, 3200, { q: 0.8, pink: true, shape: (x) => x * x }), g(720), 0.45); // engines spin up
// driving score from the attack to the crash (D minor, 140 bpm)
const clock = makeClock({ bpm: 140, offset: g(180) });
const { T, BEAT } = clock;
const roots = ['D2', 'D2', 'A#1', 'C2', 'D2', 'D2', 'A#1', 'A1'];
for (let b = 0; ; b++) {
  const t0 = T(b); if (t0 >= g(P0 + 625)) break;
  if (t0 >= g(P0 + 300) && t0 < g(P0 + 480)) continue; // the narrated re-entry: held strings only
  const r = m(roots[b % roots.length]);
  const build = Math.min(1, b / 24);
  for (let s = 0; s < 8; s++) { const x = I.pizz(r + 24 + [0, 0, 7, 0, 12, 0, 7, 3][s]); music.addMono(x, t0 + s * BEAT / 2, 0.14 + build * 0.05); }
  const st = I.strings(r + 12, 4 * BEAT * 0.95, { attack: 0.1, release: 0.4, bright: 0.7 }); music.addStereo(st.L, st.R, t0, 0.08 + build * 0.04);
  for (let s = 0; s < 8; s++) if ([0, 3, 4, 6].includes(s)) drums.addMono(I.tom(s === 0 ? 80 : 118, 0.24), t0 + s * BEAT / 2, s === 0 ? 0.6 : 0.33);
  drums.addMono(I.snare({ tone: 0.3, decay: 0.14 }), T(b, 1), 0.25); drums.addMono(I.snare({ tone: 0.3, decay: 0.14 }), T(b, 3), 0.25);
}

// ---------- ACT 2: piloting (780 - 1420) ----------
const p = (fr) => g(P0 + fr);
amb.addMono(I.noiseSweep(g(625), 60, 150, { q: 0.4, pink: true }), p(0), 0.7); // engine roar
sfx.addMono(I.noiseSweep(1.4, 300, 8000, { q: 1, pink: true, shape: (x) => x * x }), p(110) - 1.3, 0.5);
braam(p(110), 'F2', 1.8);
for (const fr of [130, 158, 176, 205, 222]) laser(p(fr), rnd(fr) * 2 - 1);
for (const fr of [150, 195]) sfx.addMono(I.noiseSweep(0.7, 700, 3200, { q: 1.2, pink: true, shape: (x) => Math.sin(Math.PI * x) }), p(fr), 0.38);
impact(p(250), 1.8, -0.6); groan(p(255), 2.4, 75);
for (let t = p(252); t < p(625); t += 0.42) sfx.addMono(I.bell(1046, 0.12, 1.5, 2), t, 0.1); // warning beeps
for (let i = 0; i < 26; i++) sfx.addMono(I.noiseSweep(0.08, 5000, 2500, { q: 0.5, pink: false }), p(255) + i * 0.13 + rnd(i) * 0.05, 0.07); // electrical crackle
// re-entry (under the narration): a deep roar, metal stress, held strings
amb.addMono(I.noiseSweep(g(180), 70, 380, { q: 0.5, pink: true, shape: (x) => Math.sin(Math.PI * Math.min(1, x * 1.4)) }), p(300), 0.9);
groan(p(330), 2.6, 65); groan(p(420), 2.2, 80);
for (const [n, at] of [['D2', 300], ['A#1', 390]]) for (const x of [m(n), m(n) + 7, m(n) + 15]) { const s = I.strings(x, 3.2, { attack: 0.8, release: 1 }); music.addStereo(s.L, s.R, p(at), 0.08); }
// the fall: wind rushing, faster beeps, BRAAM on "TARIK", the crash
amb.addMono(I.noiseSweep(g(145), 300, 2400, { q: 0.6, pink: true, shape: (x) => x }), p(480), 0.75);
for (let i = 0; i < 14; i++) sfx.addMono(I.bell(1400, 0.06, 1, 2), p(555) + i * 0.15, 0.1);
braam(p(555), 'D2', 2.0);
sfx.addMono(I.noiseSweep(0.6, 400, 9000, { q: 1, pink: true, shape: (x) => x * x * x }), p(625) - 0.55, 0.5);
impact(p(625), 2.6, 0); impact(p(625) + 0.18, 1.4, 0.5);
tinnitus(p(626), 3.5);

// ---------- TRANSITION: planet antah berantah (1420 - 1630) ----------
for (const [n, at] of [['A2', 0.3], ['E3', 0.3], ['C4', 1.5], ['B3', 3.2]]) { const s = I.strings(m(n), 5.5, { attack: 1.4, release: 1.6 }); music.addStereo(s.L, s.R, g(T0) + at, 0.08); verb.addStereo(s.L, s.R, g(T0) + at, 0.05); }
sfx.addMono(I.subBoom(2.5), g(T0 + 55), 0.35);
['E5', 'B4', 'C5', 'A4'].forEach((n, i) => { const x = I.musicBox(m(n)); music.addMono(x, g(T0 + 60) + i * 0.9, 0.12); dly.addMono(x, g(T0 + 60) + i * 0.9, 0.08); verb.addMono(x, g(T0 + 60) + i * 0.9, 0.12); });
for (let i = 0; i < 12; i++) sfx.addMono(I.woodTick(3.5), g(T0 + 20) + i * 0.066, 0.05); // typewriter

// ---------- ACT 3: stranded (1630 - 2470) ----------
const l = (fr) => g(L0 + fr);
for (let i = 0; i < 12; i++) amb.addMono(I.noiseSweep(3.4, 250 + (i % 3) * 90, 650, { q: 0.5, pink: true, shape: (x) => Math.sin(Math.PI * x) }), l(0) + i * 2.4, 0.28, i % 2 ? 0.5 : -0.5);
tinnitus(l(0), 3.2);
for (let i = 0; i < 40; i++) { const t = l(135) + i * 0.07 + (i % 3) * 0.013; if (t > l(230)) break; sfx.addMono(I.woodTick(2.5 + (i % 4) * 0.4), t, 0.08, -0.5); }
const prog = [[0, ['A2', 'E3', 'C4']], [1, ['F2', 'C3', 'A3']], [2, ['D2', 'A2', 'F3']], [3, ['E2', 'B2', 'G#3']], [4, ['F2', 'C3', 'A3', 'E4']], [5, ['C3', 'G3', 'E4']], [6, ['D2', 'A2', 'F3', 'C4']], [7, ['E2', 'B2', 'G#3']], [8, ['A2', 'E3', 'C4']]];
for (const [b, notes] of prog) for (const n of notes) { const s = I.strings(m(n), 2.9, { attack: 0.8, release: 1.2 }); music.addStereo(s.L, s.R, l(0) + b * 2.67, 0.07); }
for (let i = 0; i < 10; i++) sfx.addMono(I.noiseSweep(0.18, 2500, 2500, { q: 0.4, pink: false }), l(238) + i * 0.27, 0.12); // radio static
let mt = l(305) - 0.05;
for (const sym of '...---...') { const len = sym === '.' ? 0.08 : 0.22; sfx.addMono(tone(len, (s, u) => Math.sin(2 * Math.PI * 1200 * s) * 0.4 * Math.min(1, u * 20, (1 - u) * 20)), mt, 0.35); mt += len + 0.06; }
['E5', 'A5', 'C#6'].forEach((n, i) => sfx.addMono(I.ting(m(n)), mt + 0.05 + i * 0.1, 0.25));
sfx.addMono(I.noiseSweep(1.8, 300, 6000, { q: 0.8, pink: true, shape: (x) => x * x }), l(360) - 0.5, 0.16); // sky reveal swell
for (let i = 0; i < 16; i++) sfx.addMono(I.noiseSweep(0.12, 3000, 1800, { q: 0.6, pink: true }), l(545) + i * 0.15 + (i % 2) * 0.04, 0.07 + i * 0.012, 0.3); // rustling
for (const fr of [550, 572, 592]) drums.addMono(I.heartbeat(), l(fr), 0.5);
sfx.addMono(I.pop(1.3), l(600), 0.5);
amb.addMono(I.noiseSweep(g(745 - 690), 38, 80, { q: 0.5, pink: true }), l(690), 0.6); // the boulder rumbles
impact(l(745), 1.2, 0.4); braam(l(745), 'A1', 2.2);
// it turns to look at Arkand: a deep grinding slide
sfx.addMono(tone(0.9, (s, u) => Math.tanh(4 * Math.sin(2 * Math.PI * (55 - 20 * u) * s) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 23 * s))) * Math.sin(Math.PI * u) * 0.6), l(768), 0.7);
sfx.addMono(I.noiseSweep(0.9, 300, 120, { q: 0.7, pink: true }), l(768), 0.35);
// the fall in slow motion: a long low whoosh, slowed heartbeat, a muffled hit on the ground
sfx.addMono(I.noiseSweep(2.6, 1800, 90, { q: 0.6, pink: true, shape: (x) => Math.sin(Math.PI * Math.min(1, x * 1.2)) }), l(800), 0.55);
sfx.addMono(tone(3.0, (s, u) => Math.sin(2 * Math.PI * (70 - 35 * u) * s) * (1 - u) * 0.5), l(800), 0.6); // pitched-down "slow-mo" drop
for (let k = 0; k < 9; k++) drums.addMono(I.heartbeat(), l(808) + k * 1.45, 0.55);
sfx.addMono(I.thud(38, 0.4), l(862), 0.8); sfx.addMono(I.subBoom(2.2), l(862), 0.45);
tinnitus(l(864), 4.5);
// "BERSAMBUNG": a reverse swell into a huge hit, then a dark pad under the call to action
sfx.addMono(I.noiseSweep(1.4, 200, 9000, { q: 0.9, pink: true, shape: (x) => x * x * x }), l(905) - 1.35, 0.4);
braam(l(905), 'D2', 3.4);
for (const x of [m('D2'), m('D#2')]) { const s2 = I.brassNote(x + 12, 1.6, { stab: true, bright: 0.8 }); sfx.addStereo(s2.L, s2.R, l(905), 0.3); verb.addStereo(s2.L, s2.R, l(905), 0.2); }
for (const [n, at] of [['D3', 0], ['A3', 0], ['F3', 0.1], ['C4', 2.4], ['A#3', 2.4]]) { const s2 = I.strings(m(n), 4.5, { attack: 1.0, release: 1.5 }); music.addStereo(s2.L, s2.R, l(920) + at, 0.07); }
[60, 85, 110].forEach((t, i) => { sfx.addMono(I.pop(1.4 + i * 0.25), l(905 + t), 0.45); sfx.addMono(I.ting(m(['A5', 'C#6', 'E6'][i])), l(905 + t) + 0.05, 0.25); });
// silences that make the hits land
MIX.gate(music, p(625), g(T0) + 0.3);
MIX.gate(drums, p(625), DURATION);
MIX.gate(amb, p(625) + 0.08, g(T0) + 0.2);
MIX.gate(music, l(690), l(915));

// ---------- voices ----------
const voDir = path.join(__dirname, '..', 'public', 'vo');
let found = 0;
for (const line of VO.lines) {
  const f = path.join(voDir, line.file);
  if (!fs.existsSync(f)) continue;
  const b = MIX.loadAudio(f, { at: 0, length: DURATION });
  let peak = 0;
  for (let i = 0; i < b.n; i++) peak = Math.max(peak, Math.abs(b.L[i]), Math.abs(b.R[i]));
  const gain = peak > 0 ? 0.7 / peak : 1;
  voice.addStereo(b.L.map((v) => v * gain), b.R.map((v) => v * gain), g(line.from));
  const len = (b.n / SR), slot = (line.to - line.from) / FPS;
  if (len > slot + 0.3) console.log(`  ! ${line.file}: ${len.toFixed(1)}s, slot is ${slot.toFixed(1)}s (it will run over)`);
  if (line.who === 'narator') verb.addStereo(b.L.map((v) => v * gain * 0.15), b.R.map((v) => v * gain * 0.15), g(line.from));
  found++;
}
console.log(`voices: ${found}/${VO.lines.length} files found in public/vo/`);
if (found) MIX.duck([music, drums, sfx, amb], voice, { depth: 0.55, attack: 0.02, release: 0.35, threshold: 0.03 });

const stems = { music, drums, sfx, amb, voice, verb: reverb(verb, { room: 0.88, damp: 0.25 }), dly: pingpong(dly, 0.5, 0.4, 3500) };
const mix = MIX.mixdown(stems, { music: 1.3, drums: 0.85, sfx: 1.05, amb: 0.85, voice: 1.6, verb: 1, dly: 1 });
MIX.highpass(mix, 24);
MIX.fadeOut(mix, DURATION - 1.0, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: -14 });
MIX.writeWav(path.join(__dirname, '..', 'public', 'revisi.wav'), mix);
console.log('wrote public/revisi.wav', DURATION.toFixed(1) + 's', M.lufs.toFixed(1), 'LUFS');
