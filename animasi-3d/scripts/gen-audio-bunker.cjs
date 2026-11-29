// Soundtrack for "BertahanPart1" -> public/bunker.wav. Times mirror src/bunker/Bunker.tsx (30 fps).
const path = require('path');
const E = path.join(__dirname, 'engine');
const { SR, Bus, reverb } = require(E + '/audio/dsp');
const I = require(E + '/audio/instruments');
const MIX = require(E + '/audio/mix');
const { m, makeClock } = require(E + '/music');

const f = (n) => n / 30, DURATION = 20;
const B = { hatch: 150, look: 265, dark: 335, slam: 340, inside: 347, close: 430, shelf: 505, end: 560 };
const EV = { grab: 188, pullFrom: 200, pullTo: 250, plank: 300, lamp: 352 };
const clock = makeClock({ bpm: 120, offset: 0 });
const { T, BEAT } = clock;
const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const wind = bus(), drums = bus(), music = bus(), fx = bus(), verb = bus();

// ---- the storm: layered wind + low rumble outside ----
for (let i = 0; i < 6; i++) {
  const t0 = i * 1.9, len = 2.6;
  if (t0 > f(B.dark)) break;
  wind.addMono(I.noiseSweep(len, 300 + (i % 3) * 120, 900 + (i % 2) * 500, { q: 0.6, pink: true, shape: (x) => Math.sin(Math.PI * x) }), t0, 0.5, i % 2 ? 0.4 : -0.4);
}
wind.addMono(I.noiseSweep(f(B.dark), 60, 110, { q: 0.5, pink: true }), 0, 0.8); // rumble
// ---- tense music: driving toms + low strings outside, heartbeat inside ----
clock.eachStep(0, 5.5, 8, (t, b, s) => {
  if (t >= f(B.dark)) return;
  if (s % 2 === 0) drums.addMono(I.tom(s % 4 === 0 ? 95 : 130, 0.25), t, s % 4 === 0 ? 0.55 : 0.3);
  if (s % 8 === 4) drums.addMono(I.snare({ tone: 0.3, decay: 0.15 }), t, 0.25);
  drums.addMono(I.hat(false, s + 1), t, 0.05);
});
for (let b = 0; b < 6; b++) {
  const t = T(b); if (t >= f(B.dark)) break;
  for (const n of ['D2', 'A2', 'D3', b % 2 ? 'F3' : 'E3']) { const s = I.strings(m(n), 2.1, { attack: 0.2, release: 0.6, bright: 0.6 }); music.addStereo(s.L, s.R, t, 0.09); }
}
for (let t = f(B.inside) + 0.3; t < f(B.end); t += 0.9) drums.addMono(I.heartbeat(), t, 0.55);
for (const [n, at] of [['D3', B.inside], ['F3', B.close], ['A#2', B.shelf]]) {
  for (const x of [m(n), m(n) + 3, m(n) + 7]) { const s = I.strings(x, 2.6, { attack: 0.6, release: 1.2 }); music.addStereo(s.L, s.R, f(at), 0.07); }
}
// ---- fx ----
fx.addMono(I.noiseSweep(f(EV.pullTo - EV.pullFrom), 1800, 600, { q: 6, pink: false }), f(EV.pullFrom), 0.12);  // creak
fx.addMono(I.thud(90, 0.06), f(EV.grab), 0.4);                                                                  // grab
fx.addMono(I.thwack(), f(EV.pullTo), 0.4);                                                                      // door flops open
fx.addMono(I.noiseSweep(0.8, 300, 5000, { q: 1.2, pink: true, shape: (x) => Math.sin(Math.PI * x) }), f(EV.plank) - 0.4, 0.6); // plank whoosh
fx.addMono(I.thud(55, 0.2), f(B.slam), 1.0); fx.addMono(I.subBoom(1.0), f(B.slam), 0.6);                        // SLAM
fx.addMono(I.tvClick(), f(EV.lamp), 0.4); fx.addMono(I.tvClick(), f(EV.lamp) + 0.2, 0.3);                       // lantern
fx.addMono(I.bwomp(), f(B.close), 0.25);
const sting = [m('D2'), m('D#2')];
for (const x of sting) { const s = I.brassNote(x + 12, 1.6, { stab: true, bright: 0.8 }); fx.addStereo(s.L, s.R, f(B.end), 0.35); verb.addStereo(s.L, s.R, f(B.end), 0.2); }
fx.addMono(I.subBoom(1.8), f(B.end), 0.5);

MIX.gate(wind, f(B.dark), DURATION); MIX.gate(drums, f(B.dark), f(B.inside));
const stems = { wind, drums, music, fx, verb: reverb(verb, { room: 0.85 }) };
const mix = MIX.mixdown(stems, { wind: 1.1, drums: 0.9, music: 1.4, fx: 1.1, verb: 1 });
MIX.highpass(mix, 24);
MIX.fadeOut(mix, DURATION - 1.2, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: -14 });
MIX.writeWav(path.join(__dirname, '..', 'public', 'bunker.wav'), mix);
console.log('wrote public/bunker.wav', M.lufs.toFixed(1), 'LUFS');
