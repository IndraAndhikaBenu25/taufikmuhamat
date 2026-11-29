// One timeline for picture AND sound (scripts/gen-audio.js reads this too).
export const FPS = 30;
export const DURATION = 450; // 15 s

export const WALK = { from: 20, to: 120, x0: -3.2, x1: -0.75 };

export type Line = { from: number; to: number; who: "A" | "B" | "both" | "none"; text: string; hi: string };
export const LINES: Line[] = [
  { from: 8, to: 118, who: "none", text: "Sore-sore di warung kopi...", hi: "warung kopi..." },
  { from: 128, to: 205, who: "A", text: "Bang, kopi satu ya!", hi: "kopi" },
  { from: 212, to: 290, who: "B", text: "Siap! Mau manis atau pahit?", hi: "pahit?" },
  { from: 297, to: 372, who: "A", text: "Pahit aja... kayak hidupku.", hi: "hidupku." },
  { from: 378, to: 450, who: "both", text: "Kopi boleh pahit, hidup jangan.", hi: "jangan." },
];

// footsteps (one per half walk cycle)
export const STEP_EVERY = 10;
export const steps = (): number[] => {
  const out: number[] = [];
  for (let f = WALK.from + 5; f < WALK.to; f += STEP_EVERY) out.push(f);
  return out;
};
