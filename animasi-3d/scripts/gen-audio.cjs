// Synthesizes public/audio.wav: a lofi bed + footsteps + caption pops + laugh boing.
// Times mirror src/timeline.ts (frames at 30 fps).
const path = require('path');
const E = path.join(__dirname, 'engine');
const { SR, Bus, reverb } = require(E + '/audio/dsp');
const I = require(E + '/audio/instruments');
const MIX = require(E + '/audio/mix');
const Genre = require(E + '/audio/genres');
const { makeClock, makeChords } = require(E + '/music');

const FPS = 30, DURATION = 450 / FPS;
const f = (n) => n / FPS;
const LINES = [8, 128, 212, 297, 378];
const WALK = { from: 20, to: 120 }, STEP = 10;

const clock = makeClock({ bpm: 84, offset: 0 });
const { chordAt } = makeChords(clock, {
  Cmaj7: { notes: ['E3', 'G3', 'B3'], bass: 'C2' }, Am7: { notes: ['C4', 'E4', 'G3'], bass: 'A1' },
  Dm7: { notes: ['F3', 'A3', 'C4'], bass: 'D2' }, G7: { notes: ['F3', 'B3', 'D4'], bass: 'G1' },
}, [[0, 0, 4, 'Cmaj7'], [1, 0, 4, 'Am7'], [2, 0, 4, 'Dm7'], [3, 0, 4, 'G7'], [4, 0, 4, 'Cmaj7'], [5, 0, 4, 'Am7'], [6, 0, 4, 'Dm7'], [7, 0, 4, 'G7']]);

const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const drums = bus(), bass = bus(), pad = bus(), keys = bus(), fx = bus(), verb = bus();
Genre.play('lofi', { clock, from: 0, to: 1, chordAt, buses: { drums, bass, pad, keys }, drums: false });
const { kicks } = Genre.play('lofi', { clock, from: 1, to: 6, chordAt, buses: { drums, bass, pad, keys } });

for (let fr = WALK.from + 5; fr < WALK.to; fr += STEP) fx.addMono(I.woodTick(0.7 + (fr % 20 ? 0.1 : 0)), f(fr), 0.35, -0.2);
LINES.forEach((fr, i) => { const p = I.pop(1 + i * 0.1); fx.addMono(p, f(fr), 0.35); verb.addMono(p, f(fr), 0.1); });
fx.addMono(I.boing(), f(378), 0.3);
fx.addMono(I.vinyl(DURATION), 0, 0.5);

const stems = { drums, bass, pad, keys, fx, verb: reverb(verb, { room: 0.7 }) };
const mix = MIX.mixdown(stems, { drums: 0.7, bass: 0.8, pad: 1.2, keys: 1.6, fx: 1, verb: 1 });
Genre.fx('lofi', mix, { kicks, buses: [pad, keys] });
MIX.highpass(mix, 24);
MIX.fadeOut(mix, DURATION - 1.5, DURATION);
const M = MIX.master(mix, 0.8, undefined, { lufs: -14 });
MIX.writeWav(path.join(__dirname, '..', 'public', 'audio.wav'), mix);
console.log('wrote public/audio.wav', DURATION.toFixed(2) + 's', M.lufs.toFixed(1), 'LUFS');
