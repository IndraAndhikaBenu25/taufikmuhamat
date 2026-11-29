// Synthesizes public/space.wav for the "Antariksa" composition (times mirror src/Space.tsx, 30 fps).
const path = require('path');
const E = path.join(__dirname, 'engine');
const { SR, Bus, reverb, pingpong } = require(E + '/audio/dsp');
const I = require(E + '/audio/instruments');
const MIX = require(E + '/audio/mix');
const { m, makeClock } = require(E + '/music');

const f = (n) => n / 30, DURATION = 20;
const EV = { dip: 180, cutBehind: 300, flash: 330, touchdown: 375, flag: 470, ditemukan: 442, alien: 545 };
const clock = makeClock({ bpm: 80, offset: 0 }); // 1 bar = 3 s
const { T, BEAT } = clock;
const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const pad = bus(), keys = bus(), drums = bus(), bass = bus(), fx = bus(), verb = bus(), dly = bus();

// slow, wide space chords: Dmaj9 -> Bmaj7/D# -> Gmaj7 -> A -> (landing) Dmaj7 ...
const chords = [
  [0, ['D3', 'A3', 'C#4', 'E4'], 'D2'], [1, ['D#3', 'F#3', 'A#3', 'D4'], 'B1'], [2, ['B2', 'D3', 'F#3', 'A3'], 'G1'],
  [3, ['C#3', 'E3', 'A3', 'B3'], 'A1'], [4, ['D3', 'F#3', 'A3', 'C#4'], 'D2'], [5, ['B2', 'D3', 'F#3', 'A3'], 'G1'], [6, ['C#3', 'E3', 'A3', 'B3'], 'A1'],
];
for (const [b, notes, bs] of chords) {
  for (const n of notes) { const { L, R } = I.strings(m(n), 3.2, { attack: 0.8, release: 1.5 }); pad.addStereo(L, R, T(b), 0.09); }
  for (const n of notes) { const { L, R } = I.padNote(m(n) + 12, 3.2, { cutoff: 1400, attack: 1.0, release: 1.6 }); pad.addStereo(L, R, T(b), 0.04); }
  bass.addMono(I.bass(m(bs), 2.8, { bright: 0.1, sub: 1 }), T(b), 0.35);
}
// twinkling music box: a slow arpeggio (the stars)
const arp = ['A5', 'E5', 'F#5', 'C#6', 'A5', 'E6', 'D6', 'A5'];
for (let i = 0; i < 40; i++) { const t = i * BEAT / 2; if (t > f(EV.dip) - 0.3 && t < f(EV.flash)) continue; if (t > DURATION - 2) break;
  const mb = I.musicBox(m(arp[i % arp.length])); keys.addMono(mb, t, 0.09, (i % 2 ? 0.35 : -0.35)); dly.addMono(mb, t, 0.06); verb.addMono(mb, t, 0.1); }
// the trip: a light beat + engine rumble
clock.eachStep(2, 3.67, 8, (t, b, s) => { if (s % 4 === 0) drums.addMono(I.kick({ tail: 0.3 }), t, 0.6); if (s % 4 === 2) drums.addMono(I.snare({ tone: 0.4, decay: 0.12 }), t, 0.25); drums.addMono(I.hat(false, s + 3), t, 0.07); });
fx.addMono(I.noiseSweep(f(EV.flash - EV.dip), 120, 260, { q: 0.7, pink: true }), f(EV.dip), 0.25);
fx.addMono(I.noiseSweep(0.9, 400, 4000, { q: 1, pink: true, shape: (x) => x * x }), f(EV.cutBehind) - 0.9, 0.3);
fx.addMono(I.noiseSweep(1.0, 6000, 300, { q: 1, pink: true }), f(EV.flash), 0.3);
// landing
fx.addMono(I.noiseSweep(f(EV.touchdown - EV.flash), 300, 120, { q: 0.6, pink: true }), f(EV.flash), 0.25);
fx.addMono(I.thud(60, 0.12), f(EV.touchdown), 0.8); fx.addMono(I.subBoom(1.2), f(EV.touchdown), 0.4);
for (let fr = 392; fr < 452; fr += 11) fx.addMono(I.boing(), f(fr), 0.06); // bouncy low-gravity steps
fx.addMono(I.thwack(), f(EV.flag), 0.4);
[0, 1, 2, 3].forEach((i) => fx.addMono(I.ting(m(['D5', 'F#5', 'A5', 'D6'][i])), f(EV.ditemukan) + i * 0.12, 0.3));
fx.addMono(I.pop(1.6), f(EV.alien), 0.5); fx.addMono(I.pop(2.0), f(EV.alien) + 0.18, 0.4);

const stems = { pad, keys, drums, bass, fx, verb: reverb(verb, { room: 0.92, damp: 0.2 }), dly: pingpong(dly, BEAT * 0.75, 0.45, 4000) };
const mix = MIX.mixdown(stems, { pad: 1.6, keys: 1.4, drums: 0.7, bass: 0.7, fx: 1, verb: 1.2, dly: 1 }, { stemDir: process.env.STEMS ? path.join(__dirname, '..', 'out') : null });
MIX.highpass(mix, 24);
MIX.fadeOut(mix, DURATION - 1.5, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: -14 });
MIX.writeWav(path.join(__dirname, '..', 'public', 'space.wav'), mix);
console.log('wrote public/space.wav', M.lufs.toFixed(1), 'LUFS');
