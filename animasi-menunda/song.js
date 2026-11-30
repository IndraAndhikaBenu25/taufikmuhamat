// THE SONG: lofi bed + sound effects, every one tied to an event in score.js.
//   node song.js   (STEMS=1 writes stems, LUFS=-14 sets loudness)
const path = require('path');
const { SR, Bus, reverb, pingpong } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const Genre = require('./engine/audio/genres');
const sc = require('./score');
const { T, BEAT, DURATION, m, ev, clock } = sc;

const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const drums = bus(), bass = bus(), pad = bus(), keys = bus(), lead = bus(), fx = bus(), verb = bus(), dly = bus();

// intro: chords only; groove from bar 2; drums drop out for "Solusinya?"; full groove on the drop
Genre.play('lofi', { clock, from: 0, to: 2, chordAt: sc.chordAt, buses: { drums, bass, pad, keys }, drums: false, bassline: false });
Genre.play('lofi', { clock, from: 2, to: 8, chordAt: sc.chordAt, buses: { drums, bass, pad, keys }, fill: [7] });
Genre.play('lofi', { clock, from: 8, to: 8.5, chordAt: sc.chordAt, buses: { drums, bass, pad, keys }, drums: false });
const { kicks } = Genre.play('lofi', { clock, from: 9, to: 11, chordAt: sc.chordAt, buses: { drums, bass, pad, keys } });
Genre.play('lofi', { clock, from: 11, to: 12, chordAt: sc.chordAt, buses: { drums, bass, pad, keys }, drums: false, bassline: false });

// soft pad underneath
for (const c of sc.chords) {
  if (c.t0 >= ev.breath && c.t0 < ev.drop) continue;
  const t1 = c.t0 < ev.breath && c.t1 > ev.breath ? ev.breath : c.t1;
  for (const n of c.notes) { const { L, R } = I.padNote(n, t1 - c.t0, { cutoff: 900, attack: 0.4, release: 1.2 }); pad.addStereo(L, R, c.t0, 0.06); }
}

// a little e-piano hook on the drop ("Mulai aja...")
const hook = [['C5', 0, 1], ['A4', 1, 1], ['C5', 2, 2], ['E5', 4, 3], ['D5', 8, 1], ['B4', 9, 1], ['D5', 10, 2], ['G5', 12, 4]];
for (const bar of [9, 10]) for (const [n, s8, d8] of hook) {
  const t = T(bar) + (s8 * BEAT) / 2;
  if (s8 >= 8) continue; // one bar of melody per bar
  const x = Genre.lead('lofi')(m(n) + (bar === 10 ? -1 : 0), (d8 * BEAT) / 2);
  lead.addMono(x, t, 0.14); verb.addMono(x, t, 0.15); dly.addMono(x, t, 0.08);
}

// ---------- fx ----------
for (const t of sc.ticks) fx.addMono(I.woodTick(1.4), t, 1.0, 0.15); // the clock ticks
sc.notifs.forEach((t, i) => fx.addMono(I.ting(sc.notifMidi[i % sc.notifMidi.length]), t, 0.32, (i % 2 ? 0.3 : -0.3)));
for (const t of sc.checks) { fx.addMono(I.pop(1.2), t, 0.5); fx.addMono(I.scribble(0.25, Math.round(t * 9)), t, 0.18); }
for (const s of [T(2), T(4), T(8)]) fx.addMono(I.paperFwip(1, Math.round(s * 10)), s - 0.04, 0.25); // scene cuts
fx.addMono(I.bwomp(), T(8), 0.35); // "Solusinya?"
fx.addMono(I.noiseSweep(ev.drop - ev.breath - 0.15, 300, 6000, { q: 0.9, shape: (x) => x * x, pink: true }), ev.breath, 0.2);
drums.addMono(I.kick({ punch: 1.3, tail: 0.4 }), ev.drop, 0.9);
drums.addMono(I.crash(18), ev.drop, 0.35);
fx.addMono(I.subBoom(1.6), ev.drop, 0.45);
fx.addMono(I.boing(), ev.end, 0.25);
fx.addMono(I.vinyl(DURATION), 0, 0.5);

// ---------- mix ----------
const stems = { drums, bass, pad, keys, lead, fx, verb: reverb(verb, { room: 0.8, damp: 0.4 }), dly: pingpong(dly, BEAT * 0.75, 0.35, 3000) };
const GAIN = { drums: 0.7, bass: 0.8, pad: 1.4, keys: 1.6, lead: 2.2, fx: 0.9, verb: 1, dly: 1 };
const out = path.join(__dirname, 'out');
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
Genre.fx('lofi', mix, { kicks, buses: [pad, keys] });
MIX.highpass(mix, 24);
MIX.gate(mix, ev.drop - 0.12, ev.drop); // an 8th of held breath before the hit
MIX.fadeOut(mix, DURATION - 1.6, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : -14 });
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s, ${M.lufs.toFixed(1)} LUFS)`);
