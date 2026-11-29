// Shared timeline: used by the Remotion scene AND by scripts/gen-audio.ts
// (so footsteps, thunder and the gate sounds line up with the picture).

export const FPS = 30;
export const DURATION = 1140; // 38 s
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

// ---------- lightning ----------
export const LIGHTNING = [40, 252, 478, 655, 1010];
export const flashAt = (f: number) => {
  let v = 0;
  for (const L of LIGHTNING) {
    const d = f - L;
    if (d < 0 || d > 30) continue;
    let k = 0;
    if (d <= 2) k = 1;
    else if (d <= 4) k = 0.25;
    else if (d <= 7) k = 0.8;
    else k = 0.8 * Math.exp(-(d - 7) / 4);
    v = Math.max(v, k);
  }
  return v;
};

// ---------- gate ----------
export const LOCK_BREAK = 478;
export const PUSH1: [number, number] = [345, 378];
export const PUSH2: [number, number] = [440, 476];
const rattle = (f: number, [a, b]: [number, number]) =>
  f >= a && f <= b ? Math.sin(f * 2.3) * 0.035 * Math.sin(((f - a) / (b - a)) * Math.PI) : 0;

export const gateLeftAngle = (f: number) => {
  if (f < LOCK_BREAK) return rattle(f, PUSH1) + rattle(f, PUSH2);
  const t = (f - LOCK_BREAK) / FPS;
  // spring swing open, pushed by the wind
  return 1.35 - 1.35 * Math.exp(-t * 2.6) * Math.cos(t * 7.5) + Math.sin(f * 0.21) * 0.03;
};
export const gateRightAngle = (f: number) => {
  if (f < LOCK_BREAK) return -(rattle(f, PUSH1) + rattle(f, PUSH2)) * 0.7;
  return -0.12 * (1 - Math.exp(-(f - LOCK_BREAK) / 12)) - Math.sin(f * 0.17) * 0.025;
};

// ---------- Arkand path ----------
type Key = [frame: number, x: number, z: number];
const PATH: Key[] = [
  [0, 0.6, 22],
  [150, 0.6, 22],
  [330, -0.2, 7.4],
  [500, -0.2, 7.4],
  [535, -0.45, 6.2],
  [600, -0.45, 3.3],
  [665, -0.45, 1.3],
  [712, -0.6, -1.15],
  [2000, -0.6, -1.15],
];

export const groundY = (z: number) => {
  if (z >= 3.0) return 0;
  if (z <= 1.4) return 1.0;
  const s = (3.0 - z) / 0.4; // 4 steps
  const i = Math.floor(s);
  const fr = s - i;
  return Math.min(1, 0.25 * (i + smooth(fr * 2.2)));
};

const posRaw = (f: number) => {
  for (let i = 0; i < PATH.length - 1; i++) {
    const [f0, x0, z0] = PATH[i];
    const [f1, x1, z1] = PATH[i + 1];
    if (f >= f0 && f <= f1) {
      let t = (f - f0) / (f1 - f0);
      // ease into the stop at the gate and on the terrace
      if (i === 1 || i === 6) t = 1 - Math.pow(1 - t, 1.35);
      return {x: lerp(x0, x1, t), z: lerp(z0, z1, t)};
    }
  }
  const l = PATH[PATH.length - 1];
  return {x: l[1], z: l[2]};
};

// distance walked (numerically integrated, deterministic)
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

export const STRIDE = 0.48;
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
    walkAmt: clamp(speed / 0.05),
    phase: (dist / STRIDE) * Math.PI,
  };
};

// frames on which a foot hits the ground
export const STEP_FRAMES: number[] = (() => {
  const out: number[] = [];
  for (let f = 1; f <= DURATION; f++) {
    if (Math.floor(DIST[f] / STRIDE) > Math.floor(DIST[f - 1] / STRIDE)) out.push(f);
  }
  return out;
})();

// ---------- story beats ----------
export const TURN: [number, number] = [762, 795];
export const SIT: [number, number] = [800, 842];
export const SHAKE: [number, number] = [722, 752];
export const YAWN: [number, number] = [872, 915];
export const ASLEEP = 975;

// ---------- captions (2 words at a time) ----------
export const CAPTIONS: {from: number; to: number; text: string}[] = [
  {from: 8, to: 148, text: 'HUJAN DAN ANGIN KENCANG MENGHANTAM PINGGIR KOTA'},
  {from: 158, to: 325, text: 'ARKAND BERJALAN SENDIRIAN, TUBUHNYA SUDAH SANGAT LELAH'},
  {from: 335, to: 470, text: 'GERBANG KERAJAAN TUA ITU TERKUNCI RAPAT'},
  {from: 478, to: 560, text: 'TIBA-TIBA ANGIN MENDOBRAK GERBANG TERBUKA'},
  {from: 600, to: 790, text: 'AKHIRNYA DIA MENEMUKAN TEMPAT BERTEDUH'},
  {from: 820, to: 1000, text: 'DI TERAS ITU, ARKAND PUN TERTIDUR LELAP'},
];
export const KEYWORDS = [
  'HUJAN', 'ANGIN', 'KENCANG', 'ARKAND', 'LELAH', 'TERKUNCI', 'TERBUKA',
  'BERTEDUH', 'TERTIDUR', 'LELAP', 'MENDOBRAK', 'KERAJAAN',
];

// wind strength 0..~1.4 (big gust throws the gate open)
export const gustAt = (f: number) => {
  const base = 0.45 + 0.35 * Math.sin(f * 0.043) * Math.sin(f * 0.011 + 1.3);
  const burst = Math.exp(-Math.pow((f - 482) / 18, 2)); // the gust that throws the gate open
  return clamp(base + burst * 0.9, 0, 1.4);
};

