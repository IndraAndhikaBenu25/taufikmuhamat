// Shared timeline: used by the Remotion scene AND by scripts/gen-audio.ts
// (so footsteps, thunder and the gate sounds line up with the picture).
// Version 2: first-person POV through Arkand's eyes.

export const FPS = 30;
export const DURATION = 1290; // 43 s
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
export const easeInOut = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const range = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
/** 0 -> 1 -> 0 bump between a..b with soft edges of length e */
export const bump = (f: number, a: number, b: number, e = 10) => smooth(range(f, a - e, a)) * (1 - smooth(range(f, b, b + e)));

// ---------- lightning ----------
export const LIGHTNING = [75, 205, 560, 815, 1152];
export const CLOSE_STRIKE = 2; // index of the bolt that hits the tower
export const flashAt = (f: number) => {
  let v = 0;
  for (const L of LIGHTNING) {
    const d = f - L;
    if (d < 0 || d > 34) continue;
    let k = 0;
    if (d <= 2) k = 1;
    else if (d <= 4) k = 0.25;
    else if (d <= 7) k = 0.85;
    else k = 0.85 * Math.exp(-(d - 7) / 4.5);
    v = Math.max(v, k);
  }
  return v;
};

// ---------- gate ----------
export const LOCK_BREAK = 562;
export const PUSH1: [number, number] = [440, 482];
export const PUSH2: [number, number] = [524, 556];
const rattle = (f: number, [a, b]: [number, number]) =>
  f >= a && f <= b ? Math.sin(f * 2.3) * 0.045 * Math.sin(((f - a) / (b - a)) * Math.PI) : 0;

export const gateLeftAngle = (f: number) => {
  if (f < LOCK_BREAK) return rattle(f, PUSH1) + rattle(f, PUSH2);
  const t = (f - LOCK_BREAK) / FPS;
  return 1.35 - 1.35 * Math.exp(-t * 2.6) * Math.cos(t * 7.5) + Math.sin(f * 0.21) * 0.03;
};
export const gateRightAngle = (f: number) => {
  if (f < LOCK_BREAK) return -(rattle(f, PUSH1) + rattle(f, PUSH2)) * 0.7;
  return -0.12 * (1 - Math.exp(-(f - LOCK_BREAK) / 12)) - Math.sin(f * 0.17) * 0.025;
};

// ---------- Arkand path ----------
type Key = [frame: number, x: number, z: number];
const PATH: Key[] = [
  [0, 0.5, 30],
  [100, 0.5, 30],
  [380, -0.2, 8.15],
  [590, -0.2, 8.15],
  [625, -0.45, 6.0],
  [690, -0.45, 3.3],
  [745, -0.45, 1.3],
  [790, -0.6, -1.1],
  [5000, -0.6, -1.1],
];

export const groundY = (z: number) => {
  if (z >= 3.0) return 0;
  if (z <= 1.4) return 1.0;
  const s = (3.0 - z) / 0.4; // 4 steps
  const i = Math.floor(s);
  const fr = s - i;
  return Math.min(1, 0.25 * (i + smooth(fr * 2.2)));
};

// stumble: walking pauses briefly
export const STUMBLE: [number, number] = [262, 290];

const posRaw = (f: number) => {
  for (let i = 0; i < PATH.length - 1; i++) {
    const [f0, x0, z0] = PATH[i];
    const [f1, x1, z1] = PATH[i + 1];
    if (f >= f0 && f <= f1) {
      let t = (f - f0) / (f1 - f0);
      if (i === 1) {
        // slow down during the stumble (time warp)
        const lost = 18;
        const g = f - f0 - lost * smooth(range(f, STUMBLE[0], STUMBLE[1]));
        t = clamp(g / (f1 - f0 - lost));
        t = 1 - Math.pow(1 - t, 1.3);
      }
      if (i === 6) t = 1 - Math.pow(1 - t, 1.35);
      return {x: lerp(x0, x1, t), z: lerp(z0, z1, t)};
    }
  }
  const l = PATH[PATH.length - 1];
  return {x: l[1], z: l[2]};
};

const DIST: number[] = (() => {
  const d: number[] = [0];
  let prev = posRaw(0);
  for (let f = 1; f <= DURATION + 2; f++) {
    const p = posRaw(f);
    d.push(d[f - 1] + Math.hypot(p.x - prev.x, p.z - prev.z));
    prev = p;
  }
  return d;
})();

export const STRIDE = 0.5;
export const charAt = (f: number) => {
  const fi = clamp(Math.floor(f), 0, DURATION);
  const p = posRaw(f);
  const p2 = posRaw(f + 1);
  const speed = Math.hypot(p2.x - p.x, p2.z - p.z);
  const dist = DIST[fi];
  return {
    x: p.x,
    z: p.z,
    y: groundY(p.z),
    speed,
    dist,
    walkAmt: clamp(speed / 0.045),
    phase: (dist / STRIDE) * Math.PI,
  };
};

export const STEP_FRAMES: number[] = (() => {
  const out: number[] = [];
  for (let f = 1; f <= DURATION; f++) {
    if (Math.floor(DIST[f] / STRIDE) > Math.floor(DIST[f - 1] / STRIDE)) out.push(f);
  }
  return out;
})();

// ---------- story beats ----------
export const EYES_OPEN = 40;
export const SHIELD: [number, number] = [140, 335];
export const LOOK_UP: [number, number] = [388, 418];
export const LOOK_LOCK: [number, number] = [420, 438];
export const SLUMP: [number, number] = [488, 518];
export const RECOIL: [number, number] = [562, 588];
export const LOOK_TOWER: [number, number] = [648, 676];
export const TURN: [number, number] = [770, 800];
export const WIPE: [number, number] = [836, 866];
export const SIT: [number, number] = [872, 908];
export const YAWN: [number, number] = [935, 975];
export const EYES_SHUT = 1078;
export const PEEK: [number, number] = [1150, 1192]; // eyes snap open: someone at the gate
export const END_TITLE = 1205;
export const SHELTER = 788; // under the roof from here on

// eyelid closure 0 open .. 1 shut
export const lidAt = (f: number) => {
  if (f < EYES_OPEN) return 1;
  let c = 0;
  // waking: two heavy blinks
  if (f < 95) c = 1 - smooth(range(f, EYES_OPEN, 58)) + bump(f, 66, 70, 5) * 0.9;
  // normal blinks
  const b = (f + 17) % 91;
  if (f >= 95 && f < 960 && b < 5) c = Math.max(c, Math.sin((b / 5) * Math.PI));
  // flinch at lightning
  for (const L of LIGHTNING) if (f >= L && f < L + 7 && f < 1100) c = Math.max(c, 0.75 * Math.sin(((f - L) / 7) * Math.PI));
  // sleepy
  if (f >= 960) {
    const seq: [number, number][] = [
      [960, 0.15], [985, 0.55], [998, 0.2], [1015, 0.75], [1030, 0.35], [1050, 0.88], [1062, 0.6], [EYES_SHUT, 1],
    ];
    let v = seq[0][1];
    for (let i = 0; i < seq.length - 1; i++) {
      if (f >= seq[i][0]) v = lerp(seq[i][1], seq[i + 1][1], smooth(range(f, seq[i][0], seq[i + 1][0])));
    }
    c = Math.max(c, f >= EYES_SHUT ? 1 : v);
  }
  // peek at the stranger
  if (f >= PEEK[0] && f < PEEK[1] + 12) c = 1 - 0.62 * bump(f, PEEK[0] + 3, PEEK[1], 6);
  return clamp(c);
};

// ---------- captions (2 words at a time, first person) ----------
export const CAPTIONS: {from: number; to: number; text: string}[] = [
  {from: 48, to: 200, text: 'BADAI MENGAMUK DI PINGGIR KOTA...'},
  {from: 212, to: 378, text: 'AKU HARUS MENEMUKAN TEMPAT BERTEDUH'},
  {from: 386, to: 470, text: 'GERBANGNYA... TERKUNCI RAPAT'},
  {from: 486, to: 556, text: 'TENAGAKU HAMPIR HABIS'},
  {from: 566, to: 630, text: 'PETIR! GERBANGNYA TERBUKA!'},
  {from: 700, to: 790, text: 'AKHIRNYA... TEMPAT BERTEDUH'},
  {from: 905, to: 1070, text: 'MATAKU... BERAT SEKALI...'},
  {from: 1158, to: 1196, text: 'SIAPA... ITU?'},
];
export const KEYWORDS = [
  'BADAI', 'MENGAMUK', 'BERTEDUH', 'TERKUNCI', 'HABIS', 'PETIR', 'TERBUKA', 'BERAT', 'ITU', 'SIAPA',
];

// wind strength 0..~1.5
export const gustAt = (f: number) => {
  const base = 0.45 + 0.35 * Math.sin(f * 0.043) * Math.sin(f * 0.011 + 1.3);
  const burst = Math.exp(-Math.pow((f - 568) / 18, 2)); // the gust that throws the gate open
  const push = Math.exp(-Math.pow((f - 240) / 14, 2)); // the gust that makes him stumble
  return clamp(base + burst * 0.9 + push * 0.8, 0, 1.5);
};
