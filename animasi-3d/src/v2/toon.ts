// 2D "toon" characters in the reference style: big round head, thick dark outline,
// flat hair cap (bowl cut) or a black peci, tube arms with round hands, simple worried/happy faces.
// Drawn on a canvas every frame, then shown as a sprite inside the 3D world.

export const INK = "#2A2026";
export const CW = 640; // canvas size in px
export const CH = 1200;
export const FEET = 1160; // y of the soles

export type Brows = "neutral" | "worried" | "happy" | "surprised" | "determined";
export type Mouth = "smile" | "frown" | "flat" | "o" | "grin";

export type PersonPose = {
  hair: "bowl" | "peci";
  suit?: boolean; // astronaut suit
  helmet?: boolean;
  shirt?: string;
  accent?: string;
  pants?: string;
  bag?: boolean;
  // acting
  brows?: Brows;
  mouth?: Mouth;
  talk?: number; // 0..1
  blink?: boolean;
  lookX?: number; // -1..1
  lookY?: number;
  headTilt?: number; // radians
  bob?: number; // px, up = positive
  lean?: number; // radians
  walk?: number; // phase, 0 = stand
  armL?: [number, number]; // [shoulder, elbow] radians; 0 = hanging down, + = outward/up
  armR?: [number, number];
  sweat?: number; // 0..1
  sit?: boolean; // hide the legs (cockpit)
};

const tube = (c: CanvasRenderingContext2D, pts: [number, number][], w: number, fill: string) => {
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.strokeStyle = INK;
  c.lineWidth = w + 20;
  c.stroke();
  c.strokeStyle = fill;
  c.lineWidth = w;
  c.stroke();
};

const blob = (c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = 10;
  c.strokeStyle = INK;
  c.stroke();
};

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

function arm(c: CanvasRenderingContext2D, sx: number, sy: number, side: -1 | 1, a: [number, number], sleeve: string, skin: string, cuff?: string) {
  const [sh, el] = a;
  const L1 = 150, L2 = 140;
  const d1 = [side * Math.sin(sh), Math.cos(sh)];
  const ex = sx + d1[0] * L1, ey = sy + d1[1] * L1;
  const a2 = sh + el;
  const d2 = [side * Math.sin(a2), Math.cos(a2)];
  const hx = ex + d2[0] * L2, hy = ey + d2[1] * L2;
  tube(c, [[sx, sy], [ex, ey], [hx, hy]], 40, skin);
  // sleeve over the upper arm
  tube(c, [[sx, sy], [sx + d1[0] * 70, sy + d1[1] * 70]], 58, sleeve);
  if (cuff) tube(c, [[ex + d2[0] * 95, ey + d2[1] * 95], [ex + d2[0] * 110, ey + d2[1] * 110]], 46, cuff);
  blob(c, hx, hy, 28, skin);
}

export function drawPerson(c: CanvasRenderingContext2D, p: PersonPose, frame: number) {
  const suit = !!p.suit;
  const shirt = p.shirt ?? "#56704F";
  const pants = p.pants ?? "#3B3442";
  const skin = suit ? "#E9ECF2" : "#E4E1DE"; // the arms are suit-white or pale
  const face = "#ECE8E4";
  const cx = CW / 2;
  const bob = p.bob ?? 0;
  const walk = p.walk ?? 0;
  const swing = walk ? Math.sin(walk) * 0.32 : 0;

  c.save();
  c.translate(cx, FEET - bob);
  c.rotate(p.lean ?? 0);
  c.translate(-cx, -FEET);

  // ---- legs ----
  if (!p.sit) {
    for (const s of [-1, 1] as const) {
      const hip = [cx + s * 55, 800];
      const a = s * swing;
      const fx = hip[0] + Math.sin(a) * 330, fy = hip[1] + Math.cos(a) * 330;
      tube(c, [[hip[0], hip[1]], [fx, fy]], 52, suit ? "#DCE0E8" : pants);
      c.beginPath();
      c.ellipse(fx + s * 14, fy + 18, 50, 26, 0, 0, Math.PI * 2);
      c.fillStyle = suit ? "#8B93A6" : "#2A2026";
      c.fill();
      c.lineWidth = 10;
      c.strokeStyle = INK;
      c.stroke();
    }
  }

  // ---- backpack (suit) ----
  if (suit) {
    c.beginPath();
    c.roundRect(cx - 165, 520, 330, 280, 40);
    c.fillStyle = "#AAB2C2";
    c.fill();
    c.lineWidth = 10;
    c.strokeStyle = INK;
    c.stroke();
  }

  // ---- torso (t-shirt) ----
  const torso = new Path2D();
  torso.moveTo(cx - 125, 525);
  torso.quadraticCurveTo(cx, 490, cx + 125, 525);
  torso.quadraticCurveTo(cx + 138, 690, cx + 118, 835);
  torso.quadraticCurveTo(cx, 850, cx - 118, 835);
  torso.quadraticCurveTo(cx - 138, 690, cx - 125, 525);
  c.fillStyle = suit ? "#EEF1F6" : shirt;
  c.fill(torso);
  // soft shading on one side
  c.save();
  c.clip(torso);
  const g = c.createLinearGradient(cx - 140, 0, cx + 140, 0);
  g.addColorStop(0, "rgba(255,255,255,0.10)");
  g.addColorStop(1, "rgba(0,0,0,0.22)");
  c.fillStyle = g;
  c.fillRect(cx - 150, 480, 300, 380);
  if (suit) {
    c.fillStyle = p.accent ?? "#4FB37A";
    c.fillRect(cx - 150, 760, 300, 26);
    c.beginPath();
    c.roundRect(cx - 55, 600, 110, 80, 14);
    c.fillStyle = "#5E6B85";
    c.fill();
    ["#FF6B6B", "#FFD54F", "#69F0AE"].forEach((col, i) => {
      c.beginPath();
      c.arc(cx - 30 + i * 30, 640, 10, 0, Math.PI * 2);
      c.fillStyle = (frame + i * 7) % 40 < 30 ? col : shade(col, -0.5);
      c.fill();
    });
  }
  c.restore();
  c.lineWidth = 10;
  c.strokeStyle = INK;
  c.stroke(torso);

  // bag strap across the chest + the bag at the hip
  if (p.bag) {
    tube(c, [[cx - 105, 535], [cx + 110, 800]], 22, "#3A3036");
    c.beginPath();
    c.roundRect(cx + 70, 770, 150, 110, 12);
    c.fillStyle = "#3E3439";
    c.fill();
    c.stroke();
  }

  // ---- arms ----
  const sleeve = suit ? "#EEF1F6" : shirt;
  const cuff = suit ? p.accent ?? "#4FB37A" : undefined;
  const walkArm = walk ? Math.sin(walk) * 0.35 : 0;
  const aL = p.armL ?? [0.12 - walkArm, 0.1];
  const aR = p.armR ?? [0.12 + walkArm, 0.1];
  arm(c, cx - 128, 545, -1, aL, sleeve, skin, cuff);
  arm(c, cx + 128, 545, 1, aR, sleeve, skin, cuff);

  // ---- neck + head ----
  c.beginPath();
  c.roundRect(cx - 30, 455, 60, 70, 10);
  c.fillStyle = face;
  c.fill();
  c.lineWidth = 10;
  c.strokeStyle = INK;
  c.stroke();
  if (suit) {
    c.beginPath();
    c.ellipse(cx, 512, 105, 26, 0, 0, Math.PI * 2);
    c.fillStyle = "#AAB2C2";
    c.fill();
    c.stroke();
  }

  const hx = cx, hy = 310, R = 150;
  c.save();
  c.translate(hx, hy);
  c.rotate(p.headTilt ?? 0);
  c.beginPath();
  c.arc(0, 0, R, 0, Math.PI * 2);
  const fg = c.createRadialGradient(-50, -60, 20, 0, 0, R);
  fg.addColorStop(0, "#F7F4F1");
  fg.addColorStop(1, "#D9D3CF");
  c.fillStyle = fg;
  c.fill();

  // hair
  if (p.hair === "bowl") {
    c.beginPath();
    c.arc(0, 0, R, Math.PI + 0.42, -0.36);
    c.quadraticCurveTo(R * 0.25, -R * 0.42, -R * 0.2, -R * 0.36);
    c.quadraticCurveTo(-R * 0.6, -R * 0.32, Math.cos(Math.PI + 0.42) * R, Math.sin(Math.PI + 0.42) * R);
    c.fillStyle = "#1F1A1E";
    c.fill();
  } else {
    // peci: a black flat cap
    c.beginPath();
    c.moveTo(-R * 0.98, -R * 0.42);
    c.lineTo(-R * 0.88, -R * 1.12);
    c.quadraticCurveTo(0, -R * 1.2, R * 0.88, -R * 1.12);
    c.lineTo(R * 0.98, -R * 0.42);
    c.quadraticCurveTo(0, -R * 0.52, -R * 0.98, -R * 0.42);
    c.fillStyle = "#1C181B";
    c.fill();
    c.lineWidth = 10;
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = "#3A3036";
    c.fillRect(-R * 0.9, -R * 0.62, R * 1.8, 10);
  }
  c.beginPath();
  c.arc(0, 0, R, 0, Math.PI * 2);
  c.lineWidth = 12;
  c.strokeStyle = INK;
  c.stroke();

  // face
  const lx = (p.lookX ?? 0) * 14, ly = (p.lookY ?? 0) * 10;
  const brows = p.brows ?? "neutral";
  const eyeY = 10;
  for (const s of [-1, 1]) {
    const ex = s * 52 + lx;
    if (p.blink) {
      c.beginPath();
      c.moveTo(ex - 16, eyeY + ly);
      c.quadraticCurveTo(ex, eyeY + 8 + ly, ex + 16, eyeY + ly);
      c.lineWidth = 8;
      c.strokeStyle = INK;
      c.stroke();
    } else {
      const big = brows === "surprised" ? 1.25 : 1;
      c.beginPath();
      c.ellipse(ex, eyeY + ly, 15 * big, 21 * big, 0, 0, Math.PI * 2);
      c.fillStyle = INK;
      c.fill();
      c.beginPath();
      c.arc(ex + 5, eyeY - 7 + ly, 5, 0, Math.PI * 2);
      c.fillStyle = "#FFFFFF";
      c.fill();
    }
    // brows: thick short strokes
    const by = -42 + (brows === "surprised" ? -14 : 0);
    const inner = brows === "worried" ? -14 : brows === "determined" ? 10 : brows === "happy" ? -4 : 0;
    const outer = brows === "worried" ? 6 : brows === "determined" ? -6 : brows === "happy" ? -8 : 0;
    c.beginPath();
    c.moveTo(s * 28 + lx * 0.5, by + inner);
    c.lineTo(s * 76 + lx * 0.5, by + outer);
    c.lineCap = "round";
    c.lineWidth = 12;
    c.strokeStyle = INK;
    c.stroke();
  }
  // nose (the little hook)
  c.beginPath();
  c.moveTo(4 + lx * 0.6, 42);
  c.quadraticCurveTo(24 + lx * 0.6, 54, 6 + lx * 0.6, 68);
  c.lineWidth = 8;
  c.strokeStyle = INK;
  c.stroke();
  // mouth
  const talk = p.talk ?? 0;
  const mouth = p.mouth ?? "smile";
  const my = 96 + ly * 0.5;
  c.lineWidth = 9;
  c.strokeStyle = INK;
  c.fillStyle = INK;
  if (talk > 0.05 || mouth === "o") {
    const h = mouth === "o" ? 22 : 6 + talk * 22;
    c.beginPath();
    c.ellipse(lx * 0.5, my + 4, mouth === "o" ? 16 : 26, h, 0, 0, Math.PI * 2);
    c.fill();
    if (h > 14) {
      c.beginPath();
      c.ellipse(lx * 0.5, my + 4 + h * 0.45, 14, h * 0.35, 0, 0, Math.PI * 2);
      c.fillStyle = "#C9505B";
      c.fill();
    }
  } else if (mouth === "grin") {
    c.beginPath();
    c.moveTo(-40 + lx * 0.5, my - 6);
    c.quadraticCurveTo(lx * 0.5, my + 52, 40 + lx * 0.5, my - 6);
    c.closePath();
    c.fill();
  } else {
    const curve = mouth === "smile" ? 22 : mouth === "frown" ? -18 : 0;
    c.beginPath();
    c.moveTo(-30 + lx * 0.5, my);
    c.quadraticCurveTo(lx * 0.5, my + curve, 30 + lx * 0.5, my);
    c.stroke();
  }
  // sweat drop
  if ((p.sweat ?? 0) > 0) {
    c.globalAlpha = p.sweat!;
    c.beginPath();
    const sx = R * 0.78, sy = -R * 0.15 + ((frame % 30) / 30) * 30;
    c.moveTo(sx, sy - 22);
    c.quadraticCurveTo(sx + 16, sy + 4, sx, sy + 10);
    c.quadraticCurveTo(sx - 16, sy + 4, sx, sy - 22);
    c.fillStyle = "#8FD3FF";
    c.fill();
    c.lineWidth = 6;
    c.stroke();
    c.globalAlpha = 1;
  }
  c.restore();

  // helmet bubble
  if (p.helmet) {
    c.beginPath();
    c.arc(hx, hy + 10, 205, 0, Math.PI * 2);
    c.fillStyle = "rgba(170,215,255,0.16)";
    c.fill();
    c.lineWidth = 12;
    c.strokeStyle = INK;
    c.stroke();
    c.beginPath();
    c.arc(hx, hy + 10, 175, Math.PI * 1.08, Math.PI * 1.42);
    c.lineWidth = 16;
    c.strokeStyle = "rgba(255,255,255,0.75)";
    c.stroke();
    c.beginPath();
    c.arc(hx, hy + 10, 175, Math.PI * 1.5, Math.PI * 1.56);
    c.stroke();
  }
  c.restore();
}

export type AlienPose = { blink?: boolean; wave?: number; lookX?: number; mouth?: Mouth; squash?: number };

export function drawAlien(c: CanvasRenderingContext2D, p: AlienPose, frame: number) {
  const cx = CW / 2, base = FEET;
  const sq = p.squash ?? 0;
  c.save();
  c.translate(cx, base);
  c.scale(1 + sq * 0.15, 1 - sq * 0.15);
  // antennae
  for (const s of [-1, 1]) {
    const tipX = s * 95 + Math.sin(frame * 0.2 + s) * 10, tipY = -560;
    c.beginPath();
    c.moveTo(s * 50, -400);
    c.quadraticCurveTo(s * 80, -480, tipX, tipY);
    c.lineWidth = 14;
    c.lineCap = "round";
    c.strokeStyle = INK;
    c.stroke();
    const glow = 0.6 + 0.4 * Math.sin(frame * 0.25 + s);
    c.beginPath();
    c.arc(tipX, tipY, 22, 0, Math.PI * 2);
    c.fillStyle = `rgba(255,240,120,${glow})`;
    c.fill();
    c.lineWidth = 8;
    c.stroke();
  }
  // body
  const body = new Path2D();
  body.moveTo(-170, 0);
  body.bezierCurveTo(-190, -260, -150, -440, 0, -440);
  body.bezierCurveTo(150, -440, 190, -260, 170, 0);
  body.closePath();
  const g = c.createLinearGradient(-170, -440, 170, 0);
  g.addColorStop(0, "#A6F08A");
  g.addColorStop(1, "#4DB866");
  c.fillStyle = g;
  c.fill(body);
  c.lineWidth = 12;
  c.strokeStyle = INK;
  c.stroke(body);
  // the waving arm
  const w = p.wave ?? 0;
  const ang = -0.6 - w * 1.4 + Math.sin(frame * 0.5) * 0.35 * w;
  c.save();
  c.translate(150, -200);
  c.rotate(ang);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, -130);
  c.lineWidth = 46;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 28;
  c.strokeStyle = "#7DD87A";
  c.stroke();
  c.beginPath();
  c.arc(0, -140, 26, 0, Math.PI * 2);
  c.fillStyle = "#7DD87A";
  c.fill();
  c.lineWidth = 10;
  c.strokeStyle = INK;
  c.stroke();
  c.restore();
  // one big eye
  const lx = (p.lookX ?? 0) * 22;
  c.beginPath();
  c.arc(0, -290, 82, 0, Math.PI * 2);
  c.fillStyle = "#FFFFFF";
  c.fill();
  c.lineWidth = 10;
  c.strokeStyle = INK;
  c.stroke();
  if (p.blink) {
    c.beginPath();
    c.moveTo(-60, -290);
    c.quadraticCurveTo(0, -260, 60, -290);
    c.stroke();
  } else {
    c.beginPath();
    c.arc(lx, -285, 38, 0, Math.PI * 2);
    c.fillStyle = INK;
    c.fill();
    c.beginPath();
    c.arc(lx + 12, -298, 11, 0, Math.PI * 2);
    c.fillStyle = "#fff";
    c.fill();
  }
  // mouth
  c.lineWidth = 9;
  c.strokeStyle = INK;
  if (p.mouth === "grin") {
    c.beginPath();
    c.moveTo(-50, -150);
    c.quadraticCurveTo(0, -95, 50, -150);
    c.closePath();
    c.fillStyle = INK;
    c.fill();
  } else {
    c.beginPath();
    c.moveTo(-36, -150);
    c.quadraticCurveTo(0, -125, 36, -150);
    c.stroke();
  }
  // cheeks
  c.fillStyle = "rgba(255,120,150,0.45)";
  c.beginPath();
  c.ellipse(-95, -170, 24, 14, 0, 0, Math.PI * 2);
  c.ellipse(95, -170, 24, 14, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
