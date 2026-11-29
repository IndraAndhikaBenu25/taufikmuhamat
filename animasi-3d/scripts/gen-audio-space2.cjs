// Soundtrack for "AntariksaV2" -> public/space2.wav. Times mirror src/v2/SpaceV2.tsx (30 fps).
const path = require('path');
const E = path.join(__dirname, 'engine');
const { SR, Bus, reverb, pingpong } = require(E + '/audio/dsp');
const I = require(E + '/audio/instruments');
const MIX = require(E + '/audio/mix');
const { m, makeClock } = require(E + '/music');

const f = (n) => n / 30, DURATION = 24;
const SC = { fly: 170, cockpit: 280, land: 400 };
const EV = { shake: 345, touchdown: 440, flag: 534, found: 518, alien: 572, hide: 586, wave: 606, title: 668 };
const clock = makeClock({ bpm: 80, offset: 0 });
const { T, BEAT } = clock;
const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const pad = bus(), keys = bus(), drums = bus(), bass = bus(), fx = bus(), verb = bus(), dly = bus(), lead = bus();

const chords = [
  [0, ['D3', 'A3', 'C#4', 'E4'], 'D2'], [1, ['B2', 'D3', 'F#3', 'A3'], 'B1'], [2, ['G2', 'B2', 'D3', 'F#3'], 'G1'],
  [3, ['A2', 'C#3', 'E3', 'G3'], 'A1'], [4, ['B2', 'D3', 'F#3', 'A3'], 'B1'], [5, ['G2', 'B2', 'D3', 'F#3'], 'G1'],
  [6, ['A2', 'C#3', 'E3', 'B3'], 'A1'], [7, ['D3', 'F#3', 'A3', 'C#4', 'E4'], 'D2'],
];
for (const [b, notes, bs] of chords) {
  const len = b === 7 ? 3.0 : 3.2;
  for (const n of notes) { const s = I.strings(m(n), len, { attack: 0.7, release: 1.4 }); pad.addStereo(s.L, s.R, T(b), 0.085); }
  for (const n of notes) { const p = I.padNote(m(n) + 12, len, { cutoff: 1500, attack: 0.9, release: 1.5 }); pad.addStereo(p.L, p.R, T(b), 0.04); }
  bass.addMono(I.bass(m(bs), 2.8, { bright: 0.1, sub: 1 }), T(b), 0.33);
}
// music-box stars (out in space), quiet in the cockpit
const arp = ['A5', 'E5', 'F#5', 'C#6', 'A5', 'E6', 'D6', 'A5'];
for (let i = 0; i < 64; i++) {
  const t = i * BEAT / 2; if (t > DURATION - 1.8) break;
  if (t > f(SC.cockpit) && t < f(SC.land)) continue;
  const mb = I.musicBox(m(arp[i % arp.length]));
  keys.addMono(mb, t, 0.085, i % 2 ? 0.35 : -0.35); dly.addMono(mb, t, 0.05); verb.addMono(mb, t, 0.1);
}
// a heartbeat-ish pulse in the cockpit, driving beat on the planet
clock.eachStep(3.75, 5, 4, (t) => drums.addMono(I.heartbeat(), t, 0.5));
clock.eachStep(5.5, 7.6, 8, (t, b, s) => {
  if (s % 4 === 0) drums.addMono(I.kick({ tail: 0.3 }), t, 0.55);
  if (s % 4 === 2) drums.addMono(I.snare({ tone: 0.4, decay: 0.12 }), t, 0.22);
  drums.addMono(I.hat(false, s + 3), t, 0.06);
});
// a little hook for "teman baru"
[['F#5', 0], ['A5', 0.5], ['B5', 1], ['A5', 1.5], ['D6', 2]].forEach(([n, b]) => {
  const x = I.epiano(m(n), 0.6); const t = f(EV.wave) + b * BEAT; lead.addMono(x, t, 0.22); verb.addMono(x, t, 0.12); });

// ---- fx ----
fx.addMono(I.noiseSweep(f(SC.cockpit - SC.fly), 140, 300, { q: 0.7, pink: true }), f(SC.fly), 0.25);     // engine roar
fx.addMono(I.noiseSweep(0.8, 500, 5000, { q: 1, pink: true, shape: (x) => x * x }), f(SC.fly) - 0.8, 0.25);
fx.addMono(I.noiseSweep(0.6, 5000, 300, { q: 1, pink: true }), f(SC.cockpit) - 0.1, 0.25);
for (let i = 0; i < 6; i++) fx.addMono(I.bell(880, 0.25, 2, 1.5), f(EV.shake) + i * 0.42, 0.18);               // alarm
fx.addMono(I.thud(70, 0.1), f(EV.shake), 0.6);
fx.addMono(I.noiseSweep(1.2, 300, 8000, { q: 0.9, pink: true, shape: (x) => x * x }), f(SC.land) - 1.2, 0.3);
fx.addMono(I.noiseSweep(f(EV.touchdown - SC.land), 320, 120, { q: 0.6, pink: true }), f(SC.land), 0.28);
fx.addMono(I.thud(60, 0.12), f(EV.touchdown), 0.85); fx.addMono(I.subBoom(1.3), f(EV.touchdown), 0.45);
for (let fr = 458; fr < 520; fr += 11) fx.addMono(I.boing(), f(fr), 0.05);
for (let fr = 472; fr < 530; fr += 10) fx.addMono(I.boing(), f(fr), 0.035, 0.3);
[0, 1, 2, 3].forEach((i) => fx.addMono(I.ting(m(['D5', 'F#5', 'A5', 'D6'][i])), f(EV.found) + i * 0.12, 0.3));
fx.addMono(I.thwack(), f(EV.flag), 0.45);
fx.addMono(I.pop(1.6), f(EV.alien), 0.5); fx.addMono(I.pop(2.1), f(EV.alien) + 0.2, 0.4);
fx.addMono(I.bwomp(), f(EV.hide), 0.3);
fx.addMono(I.whistle(0.4), f(EV.wave) - 0.1, 0.12);
const big = I.crash(18); fx.addMono(big, f(EV.title), 0.2); verb.addMono(big, f(EV.title), 0.2);

const stems = { pad, keys, drums, bass, lead, fx, verb: reverb(verb, { room: 0.92, damp: 0.2 }), dly: pingpong(dly, BEAT * 0.75, 0.45, 4000) };
const mix = MIX.mixdown(stems, { pad: 1.6, keys: 1.4, drums: 0.7, bass: 0.7, lead: 1.4, fx: 1, verb: 1.2, dly: 1 }, { stemDir: process.env.STEMS ? path.join(__dirname, '..', 'out') : null });
MIX.highpass(mix, 24);
MIX.fadeOut(mix, DURATION - 1.4, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: -14 });
MIX.writeWav(path.join(__dirname, '..', 'public', 'space2.wav'), mix);
console.log('wrote public/space2.wav', M.lufs.toFixed(1), 'LUFS');
