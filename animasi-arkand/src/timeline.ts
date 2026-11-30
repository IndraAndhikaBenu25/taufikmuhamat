// Shared timeline: used by the Remotion scene AND by scripts/gen-audio.ts
// Version 4: first-person POV, narrated, slow-motion cliffhanger + call to action.

export const FPS = 30;
export const DURATION = 3320; // 110.7 s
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

// ---------- story beats ----------
export const EYES_OPEN = 50;
export const LOOK_PALACE: [number, number] = [100, 160];
export const LOOK_BACK: [number, number] = [258, 372]; // look back at the city that rejected him
export const WALK_START = 385;
export const SHIELD: [number, number] = [380, 820];
export const STUMBLE: [number, number] = [660, 688];
export const ARRIVE = 840;
export const LOOK_UP: [number, number] = [850, 950];
export const LOOK_LOCK: [number, number] = [1042, 1070];
export const PUSH1: [number, number] = [1090, 1160];
export const SLUMP: [number, number] = [1185, 1260];
export const PUSH2: [number, number] = [1270, 1312];
export const DESPAIR: [number, number] = [1318, 1338];
export const LOCK_BREAK = 1340;
export const RECOIL: [number, number] = [1340, 1370];
export const GATE_LEAVE = 1395;
export const LOOK_TOWER: [number, number] = [1378, 1415];
export const LOOK_WINDOW: [number, number] = [1450, 1530]; // glowing eyes in the dark window
export const STEPS: [number, number] = [1610, 1655];
export const SHELTER = 1710; // under the roof from here on
export const TURN: [number, number] = [1708, 1740];
export const WIPE: [number, number] = [1755, 1790];
export const SIT: [number, number] = [1800, 1840];
export const LOOK_LANTERN: [number, number] = [2110, 2195];
export const YAWN: [number, number] = [2298, 2343];
export const EYES_SHUT = 2725;
export const PEEK: [number, number] = [2772, 2850]; // eyes snap open: someone at the gate (ends in slow-mo, scene time)
export const END_TITLE = 2816; // BERSAMBUNG over the slow-motion shot
export const SLOWMO_START = 2796;
export const SLOWMO_RATE = 0.2;
export const CTA_START = 3032; // like / share / komen
/** real frame -> frame of the 3D scene (slows down for the cliffhanger) */
export const sceneFrame = (f: number) => (f < SLOWMO_START ? f : SLOWMO_START + (f - SLOWMO_START) * SLOWMO_RATE);

// ---------- lightning ----------
export const LIGHTNING = [165, 540, 1336, 1750, 2774];
export const CLOSE_STRIKE = 2; // index of the bolt that hits the keep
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
  [0, 0.5, 32],
  [WALK_START, 0.5, 32],
  [ARRIVE, -0.2, 8.15],
  [GATE_LEAVE - 15, -0.2, 8.15],
  [GATE_LEAVE + 25, -0.45, 6.0],
  [STEPS[0] - 30, -0.45, 3.3],
  [STEPS[1], -0.45, 1.3],
  [SHELTER + 5, -0.6, -1.1],
  [99999, -0.6, -1.1],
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
      if (i === 1) {
        // lose ground during the stumble
        const lost = 20;
        const g = f - f0 - lost * smooth(range(f, STUMBLE[0], STUMBLE[1]));
        t = clamp(g / (f1 - f0 - lost));
        t = 1 - Math.pow(1 - t, 1.3);
      }
      if (i === 4) {
        // slow, cautious walk across the courtyard (pause while looking at the window)
        const pause = 30;
        const g = f - f0 - pause * smooth(range(f, LOOK_WINDOW[0], LOOK_WINDOW[0] + 35));
        t = clamp(g / (f1 - f0 - pause));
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

// eyelid closure 0 open .. 1 shut
export const lidAt = (f: number) => {
  if (f < EYES_OPEN) return 1;
  let c = 0;
  // waking: two heavy blinks
  if (f < 110) c = 1 - smooth(range(f, EYES_OPEN, 75)) + bump(f, 84, 89, 5) * 0.9;
  // normal blinks
  const b = (f + 17) % 97;
  if (f >= 110 && f < 2348 && b < 5) c = Math.max(c, Math.sin((b / 5) * Math.PI));
  // flinch at lightning
  for (const L of LIGHTNING) if (f >= L && f < L + 7 && f < EYES_SHUT) c = Math.max(c, 0.75 * Math.sin(((f - L) / 7) * Math.PI));
  // sleepy
  if (f >= 2348) {
    const seq: [number, number][] = [
      [2348, 0.1], [2410, 0.45], [2440, 0.15], [2500, 0.6], [2545, 0.3], [2610, 0.78], [2650, 0.5], [2695, 0.9], [EYES_SHUT, 1],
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

export const KEYWORDS = [
  'ARKAND', 'BADAI', 'MENGUSIRKU', 'KOSONG', 'BERANI', 'BUKA', 'HABIS', 'TERBUKA', 'MASUK', 'DIAWASI',
  'AMAN', 'LENTERA', 'BERAT', 'TIDUR', 'ITU', 'SIAPA', 'MENJATUHKANKU', 'MELARIKAN', 'MENGIKUTIKU',
  'AYAH', 'PAMAN', 'PAMANMU', 'SAMPAI', 'MANSION', 'TERKUNCI',
];

// wind strength 0..~1.5
export const gustAt = (f: number) => {
  const base = 0.45 + 0.35 * Math.sin(f * 0.043) * Math.sin(f * 0.011 + 1.3);
  const burst = Math.exp(-Math.pow((f - (LOCK_BREAK + 6)) / 18, 2)); // the gust that throws the gate open
  const push = Math.exp(-Math.pow((f - (STUMBLE[0] - 22)) / 14, 2)); // the gust that makes him stumble
  return clamp(base + burst * 0.9 + push * 0.8, 0, 1.5);
};
