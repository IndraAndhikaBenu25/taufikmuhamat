// THE SCORE: one source of truth for music AND picture.
// Story: "Kenapa kita suka menunda-nunda?" (Why do we procrastinate?) as a 9:16 Reels explainer.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock, makeChords } = MU;

  const FPS = 30;
  const FORMAT = U.pickFormat('9:16');
  const STYLE = 'flat';
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;
  const clock = makeClock({ bpm: 90, offset: 0 }); // 1 beat = 0.667s, 1 bar = 2.667s
  const { T, BEAT } = clock;
  const DURATION = T(12) + 1.6;

  // scenes (each starts on a bar line = a cut)
  const S = {
    kamar: [0, T(2)], // the room: homework open, scrolling the phone
    jam: [T(2), T(4)], // the clock runs
    otak: [T(4), T(6)], // inside the head: fear vs logic
    hp: [T(6), T(8)], // phone dopamine
    tanya: [T(8), T(9)], // "Solusinya?" + the held breath
    mulai: [T(9), T(11)], // 5-minute rule, checklist ticks
    akhir: [T(11), DURATION], // end card
  };

  const { chords, chordAt } = makeChords(clock, {
    Fmaj7: { notes: ['A3', 'C4', 'E4'], bass: 'F2' },
    Em7: { notes: ['G3', 'B3', 'D4'], bass: 'E2' },
    Dm7: { notes: ['F3', 'A3', 'C4'], bass: 'D2' },
    Cmaj7: { notes: ['E3', 'G3', 'B3'], bass: 'C2' },
    Bbmaj7: { notes: ['A3', 'D4', 'F4'], bass: 'Bb1' },
  }, [
    [0, 0, 4, 'Fmaj7'], [1, 0, 4, 'Em7'], [2, 0, 4, 'Dm7'], [3, 0, 4, 'Cmaj7'],
    [4, 0, 4, 'Fmaj7'], [5, 0, 4, 'Em7'], [6, 0, 4, 'Dm7'], [7, 0, 4, 'Cmaj7'],
    [8, 0, 2, 'Bbmaj7'],
    [9, 0, 4, 'Fmaj7'], [10, 0, 4, 'Em7'], [11, 0, 4, 'Fmaj7'], [12, 0, 4, 'Fmaj7'],
  ]);

  const ev = {
    breath: T(8, 2), // silence: the question hangs
    drop: T(9), // "Mulai aja 5 menit."
    end: T(11),
  };

  // clock ticks: one per beat in the clock scene (the hands jump on each tick)
  const ticks = [];
  for (let b = 2; b < 4; b++) for (let k = 0; k < 4; k++) ticks.push(T(b, k));
  // notifications: a chime + a heart pops out of the phone, getting faster
  const notifs = [];
  for (let k = 0; k < 4; k++) notifs.push(T(6, k));
  for (let k = 0; k < 8; k++) notifs.push(T(7, k * 0.5));
  const notifMidi = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'].map(m);
  // checklist: a box ticks on every 2 beats of the drop
  const checks = [T(9, 0.5), T(9, 2), T(10, 0), T(10, 2)];
  const checkItems = ['Buka laptop', 'Tulis 1 kalimat', 'Lanjut 1 paragraf', 'Eh, kok udah jadi?'];

  const markers = {
    jam: { t: T(2), sync: 'v' },
    otak: { t: T(4), sync: 'v' },
    hp: { t: T(6), sync: 'v' },
    tanya: { t: T(8), sync: 'v' },
    breath: ev.breath,
    drop: { t: ev.drop, sync: 'av' },
    akhir: { t: ev.end, sync: 'v' },
  };

  // on-screen text (also the subtitle track)
  const subtitles = [
    { t: 0.3, end: T(1) - 0.1, text: 'Pernah gak sih, tugas numpuk...' },
    { t: T(1), end: T(2) - 0.1, text: 'tapi kamu malah scroll HP?' },
    { t: T(2), end: T(3) - 0.1, text: 'Waktu jalan terus...' },
    { t: T(3), end: T(4) - 0.1, text: 'padahal deadline-nya besok.' },
    { t: T(4), end: T(5) - 0.1, text: 'Ternyata ini bukan soal malas.' },
    { t: T(5), end: T(6) - 0.1, text: 'Otakmu lagi kabur dari rasa gak nyaman.' },
    { t: T(6), end: T(7) - 0.1, text: 'HP kasih rasa senang instan,' },
    { t: T(7), end: T(8) - 0.1, text: 'jadi otak milih itu duluan.' },
    { t: T(9), end: T(10) - 0.1, text: 'Mulai aja 5 menit.' },
    { t: T(10), end: T(11) - 0.1, text: 'Biasanya kamu bakal lanjut sendiri.' },
  ];

  const SCORE = { FPS, FORMAT, STYLE, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, S, m, chords, chordAt, ev, ticks, notifs, notifMidi, checks, checkItems, markers, subtitles };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
