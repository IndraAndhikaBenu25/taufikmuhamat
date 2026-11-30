// Generates public/audio.wav (rain, wind, thunder, footsteps, gate, music) from code.
// Run: node scripts/gen-audio.ts
import {writeFileSync} from 'node:fs';
import {
  DURATION, FPS, LIGHTNING, LOCK_BREAK, PUSH1, PUSH2, STEP_FRAMES, CLOSE_STRIKE, ARRIVE, SLOWMO_START, CTA_START, SHELTER, STUMBLE, SLUMP, YAWN, EYES_SHUT, PEEK, END_TITLE, WIPE,
  charAt, gustAt, clamp,
} from '../src/timeline.ts';

const SR = 44100;
const N = Math.ceil((DURATION / FPS) * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);

let seed = 12345;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rnd() * 2 - 1;
const fr = (f: number) => Math.floor((f / FPS) * SR);
const add = (i: number, v: number, pan = 0) => {
  if (i < 0 || i >= N) return;
  L[i] += v * (1 - pan) * 0.5 * 2 ** 0.5;
  R[i] += v * (1 + pan) * 0.5 * 2 ** 0.5;
};

// ---------- rain bed + wind ----------
{
  let lp1 = 0, lp2 = 0, hp = 0, prev = 0, br = 0;
  let wl = 0, wb = 0, wl2 = 0, wb2 = 0;
  for (let i = 0; i < N; i++) {
    const f = (i / SR) * FPS;
    const c = charAt(f);
    const sheltered = clamp((f - SHELTER) / 20) * (f < EYES_SHUT ? 1 : 0.6);
    void c;
    // rain: filtered white noise + sparse drops
    const n = noise();
    lp1 += 0.35 * (n - lp1);
    hp = lp1 - prev;
    prev = lp1;
    lp2 += 0.08 * (n - lp2);
    let rain = hp * 0.22 + lp2 * 0.18;
    if (rnd() < 0.0025) rain += noise() * 0.25;
    const rainVol = 0.9 - sheltered * 0.25;
    if (sheltered > 0) rain = rain * (1 - sheltered * 0.5) + lp2 * sheltered * 0.25; // muffled under the roof
    const slow = clamp((f - SLOWMO_START) / 12) * (1 - clamp((f - CTA_START) / 20) * 0.7);
    if (slow > 0) rain = rain * (1 - slow * 0.85) + lp2 * slow * 0.35; // slow-motion: muffled, underwater feel
    // wind: brown noise through a moving resonant band
    const g = gustAt(f);
    br = (br + noise() * 0.02) * 0.998;
    const fc = 0.006 + g * 0.012 + Math.sin(i / SR * 0.7) * 0.003;
    const q = 0.25;
    wl += fc * wb; const hpW = br * 6 - wl - q * wb; wb += fc * hpW;
    wl2 += fc * 1.5 * wb2; const hp2 = br * 6 - wl2 - q * wb2; wb2 += fc * 1.5 * hp2;
    const wind = (wb * 0.5 * (0.35 + g * 0.6));
    const wind2 = (wb2 * 0.35 * (0.25 + g * 0.5));
    const fadeIn = clamp(i / (SR * 0.8));
    const fadeOut = clamp((N - i) / (SR * 1.2));
    const k = fadeIn * fadeOut * 0.32;
    L[i] += (rain * rainVol + wind + wind2 * 0.6) * k;
    R[i] += (rain * rainVol * 0.95 + wind * 0.7 + wind2) * k;
  }
}

{
  let a = 0; for (let i = 0; i < N; i++) a += L[i] * L[i];
  console.log('bed rms', Math.sqrt(a / N).toFixed(3));
}
// ---------- thunder ----------
LIGHTNING.forEach((Lf, idx) => {
  const start = fr(idx === CLOSE_STRIKE ? Lf : Lf + 4 + idx * 3);
  const len = SR * 4.5;
  let b = 0, lp = 0;
  const near = idx === CLOSE_STRIKE ? 2.2 : idx === 0 ? 1.2 : 1.0;
  for (let j = 0; j < len; j++) {
    const t = j / SR;
    b = (b + noise() * 0.05) * 0.997;
    lp += 0.04 * (b - lp);
    const env = (t < 0.04 ? t / 0.04 : 1) * Math.exp(-t * 0.9) * (0.7 + 0.3 * Math.sin(t * 9 + idx) * Math.sin(t * 3.1));
    let v = lp * 1.3 * env;
    if (t < 0.35) v += noise() * 0.5 * Math.exp(-t * 14) * near; // crack
    add(start + j, v * near * 0.9, Math.sin(idx * 2) * 0.4);
  }
});

// ---------- footsteps ----------
STEP_FRAMES.forEach((f, k) => {
  const c = charAt(f);
  const stone = c.z < 3.2;
  const start = fr(f);
  let bp = 0, bl = 0;
  const fc = stone ? 0.32 : 0.18;
  const len = SR * (stone ? 0.09 : 0.16);
  for (let j = 0; j < len; j++) {
    const t = j / SR;
    const n = noise();
    bl += fc * bp; const h = n - bl - 0.5 * bp; bp += fc * h;
    const env = Math.exp(-t * (stone ? 55 : 28));
    let v = bp * env * (stone ? 0.55 : 0.75);
    v += Math.sin(2 * Math.PI * (stone ? 140 : 80) * t) * Math.exp(-t * 40) * 0.35;
    add(start + j, v * 0.8, k % 2 ? 0.15 : -0.15);
  }
});

// ---------- metal clank helper ----------
const clank = (f: number, amp: number, pitch = 1) => {
  const start = fr(f);
  const parts = [523, 1371, 2213, 3402, 4870].map((p) => p * pitch);
  const len = SR * 0.5;
  for (let j = 0; j < len; j++) {
    const t = j / SR;
    let v = 0;
    parts.forEach((p, i) => (v += Math.sin(2 * Math.PI * p * t + i) * Math.exp(-t * (6 + i * 5)) / (i + 1.3)));
    v += noise() * Math.exp(-t * 90) * 0.6;
    add(start + j, v * amp, 0.1);
  }
};

// gate rattles while Arkand pushes
[PUSH1, PUSH2].forEach(([a, b], k) => {
  for (let f = a + 2; f < b; f += 3 + ((f * 7) % 3)) clank(f, 0.16 + k * 0.05, 0.9 + ((f * 13) % 7) / 40);
});
// lock snaps, padlock hits the ground
clank(LOCK_BREAK, 0.5, 1.3);
clank(LOCK_BREAK + 1, 0.35, 0.8);
clank(LOCK_BREAK + 11, 0.3, 1.6);
clank(LOCK_BREAK + 14, 0.15, 1.7);

// rusty hinge creak as the gate swings open
{
  const start = fr(LOCK_BREAK + 2);
  const len = SR * 1.6;
  let phase = 0;
  let rp = 0, rl = 0;
  for (let j = 0; j < len; j++) {
    const t = j / SR;
    const rate = 38 + 30 * Math.sin(t * 5.3) + 18 * Math.sin(t * 13.1);
    phase += rate / SR;
    const pulse = phase % 1 < 0.04 ? 1 : 0;
    const fc = 0.17;
    rl += fc * rp; const h = pulse - rl - 0.04 * rp; rp += fc * h;
    const env = Math.min(1, t / 0.05) * Math.exp(-t * 1.6);
    add(start + j, rp * env * 0.22, -0.2);
  }
}

// ---------- music ----------
const tone = (startS: number, durS: number, freq: number, amp: number, attack = 0.6, release = 1.5, pan = 0, bell = false) => {
  const s = Math.floor(startS * SR);
  const len = Math.floor((durS + release) * SR);
  for (let j = 0; j < len; j++) {
    const t = j / SR;
    let env: number;
    if (bell) env = Math.min(1, t / 0.005) * Math.exp(-t * 2.2);
    else env = Math.min(1, t / attack) * (t > durS ? Math.exp(-(t - durS) / (release / 3)) : 1);
    const v = bell
      ? Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(2 * Math.PI * freq * 2.01 * t) * Math.exp(-t * 4)
      : Math.sin(2 * Math.PI * freq * t) + 0.4 * Math.sin(2 * Math.PI * freq * 1.003 * t + 1) + 0.15 * Math.sin(2 * Math.PI * freq * 2 * t);
    add(s + j, v * env * amp, pan);
  }
};
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
// slow sad pad: Am - F - C - G - Am - Dm - F - E ...
const prog = [[57, 60, 64], [53, 57, 60], [48, 55, 60], [55, 59, 62], [57, 60, 64], [50, 53, 57], [53, 57, 60], [52, 56, 59]];
const chords = Array.from({length: 20}, (_, i) => prog[i % prog.length]);
chords.forEach((ch, i) => {
  const st = 1 + i * 4;
  if (st > DURATION / FPS - 8) return;
  const tenseCut = st > ARRIVE / FPS - 2 && st < LOCK_BREAK / FPS + 1 ? 0.35 : 1; // pad drops out at the gate (drone takes over)
  ch.forEach((m, k) => tone(st, 3.6, hz(m), 0.022 * tenseCut, 1.2, 2.0, (k - 1) * 0.3));
  tone(st, 3.6, hz(ch[0] - 12), 0.03 * tenseCut, 1.0, 2.0);
});
// tension drone at the gate, rising
{
  const s0 = fr(ARRIVE), s1 = fr(LOCK_BREAK);
  for (let i = s0; i < s1 + SR; i++) {
    const t = (i - s0) / SR;
    const k = Math.min(1, (i - s0) / (s1 - s0));
    const env = Math.min(1, t / 2) * (i > s1 ? Math.exp(-(i - s1) / (SR * 0.15)) : 1);
    const f0 = 55 * (1 + k * 0.06);
    const v = Math.sin(2 * Math.PI * f0 * t) + 0.5 * Math.sin(2 * Math.PI * f0 * 1.5 * t + 1) + 0.3 * Math.sin(2 * Math.PI * f0 * 2.02 * t);
    add(i, v * env * (0.03 + k * 0.05));
  }
}
// heavy breathing (POV): filtered noise in/out
{
  let lp = 0, bp = 0, bl = 0;
  for (let i = 0; i < N; i++) {
    const f = (i / SR) * FPS;
    if (f > EYES_SHUT + 10 || f < 30) continue;
    const tired = f < ARRIVE ? 0.8 : f < LOCK_BREAK ? 1.1 : f < SHELTER ? 0.8 : f < YAWN[0] ? 0.5 : 0.3;
    const rate = f < LOCK_BREAK ? 0.55 : 0.4;
    const ph = ((i / SR) * rate) % 1;
    const env = Math.pow(Math.sin(ph * Math.PI), 2) * (ph < 0.5 ? 1 : 0.7);
    const n = noise();
    lp += 0.25 * (n - lp);
    const fc = ph < 0.5 ? 0.09 : 0.12;
    bl += fc * bp; const h = lp - bl - 0.6 * bp; bp += fc * h;
    add(i, bp * env * 0.09 * tired);
  }
}
// heartbeat at the gate and at the peek
const heart = (f: number, amp: number) => {
  const s0 = fr(f);
  for (let j = 0; j < SR * 0.25; j++) {
    const t = j / SR;
    add(s0 + j, Math.sin(2 * Math.PI * 52 * t) * Math.exp(-t * 18) * amp);
    add(s0 + j + Math.floor(SR * 0.22), Math.sin(2 * Math.PI * 46 * t) * Math.exp(-t * 20) * amp * 0.7);
  }
};
for (let f = PUSH1[0] - 20; f < LOCK_BREAK; f += 17) heart(f, 0.25);
for (let f = PEEK[0]; f < SLOWMO_START; f += 13) heart(f, 0.35);
for (let f = SLOWMO_START + 6; f < CTA_START - 20; f += 42) heart(f, 0.5); // slow, heavy heartbeat
// slow-motion whoosh: rising noise into a deep boom
{
  const s0 = fr(SLOWMO_START - 20);
  let lp = 0;
  for (let j = 0; j < SR * 2.2; j++) {
    const t = j / SR;
    lp += (0.02 + Math.min(1, t / 0.66) * 0.2) * (noise() - lp);
    const env = t < 0.66 ? (t / 0.66) ** 2 : Math.exp(-(t - 0.66) * 2.5);
    add(s0 + j, lp * env * 0.5 + (t > 0.66 ? Math.sin(2 * Math.PI * 38 * t) * Math.exp(-(t - 0.66) * 1.8) * 0.4 : 0));
  }
}
// call-to-action pops + the 'like' tap
const pop = (f: number, p0: number, amp: number) => {
  const s0 = fr(f);
  for (let j = 0; j < SR * 0.3; j++) {
    const t = j / SR;
    const fr0 = p0 * (1 + 0.6 * Math.exp(-t * 30));
    add(s0 + j, (Math.sin(2 * Math.PI * fr0 * t) + 0.3 * Math.sin(4 * Math.PI * fr0 * t)) * Math.exp(-t * 14) * amp);
  }
};
pop(CTA_START + 14, 660, 0.16);
pop(CTA_START + 26, 784, 0.16);
pop(CTA_START + 38, 880, 0.16);
pop(CTA_START + 66, 1046, 0.2);
pop(CTA_START + 69, 1568, 0.14);
// stumble thud + splash
{
  const s0 = fr(STUMBLE[0] + 10);
  for (let j = 0; j < SR * 0.4; j++) {
    const t = j / SR;
    add(s0 + j, Math.sin(2 * Math.PI * 70 * t) * Math.exp(-t * 14) * 0.5 + noise() * Math.exp(-t * 18) * 0.35);
  }
}
void SLUMP;
// wipe rustle
{
  const s0 = fr(WIPE[0]);
  let lp = 0;
  for (let j = 0; j < SR * 1.0; j++) {
    const t = j / SR;
    lp += 0.3 * (noise() - lp);
    add(s0 + j, lp * Math.sin(Math.min(1, t) * Math.PI) * 0.18);
  }
}
// roof drips while sheltered
for (let f = SHELTER; f < DURATION - 20; f += 3 + Math.floor(rnd() * 5)) {
  const s0 = fr(f);
  const p = 1200 + rnd() * 1500;
  for (let j = 0; j < SR * 0.05; j++) add(s0 + j, Math.sin(2 * Math.PI * p * (j / SR) * (1 + j / SR * 4)) * Math.exp(-(j / SR) * 80) * 0.06, rnd() - 0.5);
}
// lullaby music box while he falls asleep
const lull = [76, 72, 69, 72, 74, 71, 67, 71, 72, 69, 64, 69, 71, 68, 64, 69];
lull.forEach((m, i) => tone(YAWN[1] / FPS + 0.5 + i * 0.55, 0.1, hz(m), 0.05, 0, 0.1, 0.25, true));
// peek: dissonant sting
{
  const st = (PEEK[0] + 2) / FPS;
  [56, 57, 63, 68].forEach((m, k) => tone(st, 1.2, hz(m), 0.04, 0.02, 1.2, (k - 1.5) * 0.4));
  tone(st, 1.4, hz(33), 0.12, 0.01, 1.5);
}
// "BERSAMBUNG" sting
{
  const st = END_TITLE / FPS;
  tone(st, 2.5, hz(45), 0.09, 0.01, 2.5);
  [57, 60, 64, 69].forEach((m, k) => tone(st + k * 0.06, 2.6, hz(m), 0.03, 0.05, 2.0, (k - 1.5) * 0.3));
  const s = Math.floor(st * SR);
  for (let j = 0; j < SR * 1.5; j++) add(s + j, noise() * Math.exp(-(j / SR) * 5) * 0.12);
}

// ---------- master: soft clip + normalize ----------
let peak = 0;
let pre = 0;
for (let i = 0; i < N; i++) pre = Math.max(pre, Math.abs(L[i]), Math.abs(R[i]));
console.log('pre peak', pre.toFixed(2));
for (let i = 0; i < N; i++) {
  L[i] = Math.tanh(L[i] * 1.2);
  R[i] = Math.tanh(R[i] * 1.2);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const gain = 0.89 / peak;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + N * 4, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(clamp(L[i] * gain, -1, 1) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(clamp(R[i] * gain, -1, 1) * 32767), 46 + i * 4);
}
writeFileSync(new URL('../public/audio.wav', import.meta.url), buf);
console.log('wrote public/audio.wav', (N / SR).toFixed(1) + 's', 'steps:', STEP_FRAMES.length, 'peak', peak.toFixed(2));
