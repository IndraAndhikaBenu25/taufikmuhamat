import React, { useMemo } from "react";
import * as THREE from "three";
import { CH, CW, FEET } from "./toon";

// ---------- deterministic noise ----------
const h2 = (x: number, y: number, s: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
const smooth = (t: number) => t * t * (3 - 2 * t);
export const vnoise = (x: number, y: number, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  const u = smooth(xf), v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const fbm = (x: number, y: number, s = 0, oct = 5) => {
  let t = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { t += amp * vnoise(x * f, y * f, s + i * 13); f *= 2; amp *= 0.5; }
  return t;
};
export const hash1 = (n: number) => h2(n, n * 0.37, 3.1);

const hex = (c: string) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mixc = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);

// textures are cached per page (each render tab builds them once)
const cache = new Map<string, THREE.Texture>();
const tex = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, img?: ImageData) => void, pixel = false) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d")!;
  if (pixel) { const img = c.createImageData(w, h); draw(c, img); c.putImageData(img, 0, 0); } else draw(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
};

export const glowTex = () =>
  tex("glow", 256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.2, "rgba(255,255,255,0.55)");
    g.addColorStop(0.5, "rgba(255,255,255,0.15)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });

export const nebulaTex = (key: string, cols: string[], seed: number) =>
  tex("neb" + key, 1024, 512, (_c, img) => {
    const d = img!.data;
    const C = cols.map(hex);
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 1024; x++) {
        const u = x / 1024, v = y / 512;
        const n = fbm(u * 6, v * 4, seed);
        const n2 = fbm(u * 10 + 5, v * 7, seed + 9);
        const band = Math.exp(-Math.pow((v - 0.5 - Math.sin(u * 6.28) * 0.12) * 3.2, 2));
        const k = Math.max(0, n * 1.4 - 0.45) * band;
        let col = mixc(C[0], C[1], Math.min(1, k * 1.6));
        col = mixc(col, C[2], Math.max(0, n2 - 0.55) * 1.5 * band);
        const star = h2(x, y, seed) > 0.9985 ? 255 : 0;
        const i = (y * 1024 + x) * 4;
        d[i] = Math.min(255, col[0] + star); d[i + 1] = Math.min(255, col[1] + star); d[i + 2] = Math.min(255, col[2] + star); d[i + 3] = 255;
      }
  }, true);

type PlanetKind = { kind: "earth" } | { kind: "rocky"; base: string; dark: string } | { kind: "gas"; stops: string[]; turb?: number } | { kind: "ice" };
export const planetTex = (key: string, k: PlanetKind, seed: number) =>
  tex("pl" + key, 512, 256, (_c, img) => {
    const d = img!.data;
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 512; x++) {
        const u = x / 512, v = y / 256;
        const n = fbm(u * 8, v * 4, seed);
        let col: number[];
        if (k.kind === "earth") {
          const land = fbm(u * 6, v * 3, seed + 2);
          const ocean = mixc(hex("#1F5FB8"), hex("#3C8EE8"), n);
          col = land > 0.52 ? mixc(hex("#3E9A4E"), hex("#B79A5C"), Math.min(1, (land - 0.52) * 4)) : ocean;
          if (Math.abs(v - 0.5) > 0.42) col = [240, 246, 255];
          const cl = fbm(u * 9 + 3, v * 5, seed + 7);
          if (cl > 0.58) col = mixc(col, [255, 255, 255], Math.min(1, (cl - 0.58) * 4));
        } else if (k.kind === "rocky") {
          col = mixc(hex(k.base), hex(k.dark), Math.max(0, n * 1.5 - 0.5));
          const cr = fbm(u * 20, v * 10, seed + 4);
          if (cr > 0.66) col = mixc(col, hex(k.dark), 0.5);
        } else if (k.kind === "gas") {
          const yy = v + (fbm(u * 5, v * 9, seed) - 0.5) * (k.turb ?? 0.12);
          const f = Math.max(0, Math.min(0.999, yy)) * (k.stops.length - 1);
          const i0 = Math.floor(f);
          col = mixc(hex(k.stops[i0]), hex(k.stops[i0 + 1]), f - i0);
          col = mixc(col, [255, 255, 255], (n - 0.5) * 0.25);
        } else {
          col = mixc(hex("#8FE3F0"), hex("#D8FBFF"), n);
        }
        const i = (y * 512 + x) * 4;
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
  }, true);

export const ringTex = (key: string, a: string, b: string) => {
  const t = tex("ring" + key, 512, 8, (c) => {
    for (let x = 0; x < 512; x++) {
      const n = fbm(x / 40, 0.5, 5);
      const alpha = Math.max(0, Math.min(1, n * 1.6 - 0.25)) * (x < 20 ? x / 20 : x > 490 ? (512 - x) / 22 : 1);
      c.fillStyle = (Math.floor(x / 37) % 2 ? a : b);
      c.globalAlpha = alpha;
      c.fillRect(x, 0, 1, 8);
    }
  });
  return t;
};

// a ring geometry whose UVs run radially (so a 1-D texture makes bands)
export const radialRing = (r0: number, r1: number) => {
  const g = new THREE.RingGeometry(r0, r1, 128, 1);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getY(i));
    uv.setXY(i, (r - r0) / (r1 - r0), 0.5);
  }
  return g;
};

export const Glow: React.FC<{ position?: [number, number, number]; size: number; color: string; opacity?: number }> = ({ position = [0, 0, 0], size, color, opacity = 1 }) => (
  <sprite position={position} scale={[size, size, 1]}>
    <spriteMaterial map={glowTex()} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
  </sprite>
);

export const Sky: React.FC<{ map: THREE.Texture; rotY?: number }> = ({ map, rotY = 0 }) => (
  <mesh rotation={[0, rotY, 0]}>
    <sphereGeometry args={[220, 64, 32]} />
    <meshBasicMaterial map={map} side={THREE.BackSide} toneMapped={false} fog={false} depthWrite={false} />
  </mesh>
);

export const Stars: React.FC<{ n?: number; seed?: number; size?: number; r?: number; twinkle?: number }> = ({ n = 1800, seed = 1, size = 2.2, r = 150, twinkle = 0 }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = hash1(i * 3 + seed) * 2 - 1, th = hash1(i * 3 + 1 + seed) * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(th) * s * r, u * r, Math.sin(th) * s * r], i * 3);
      const t = hash1(i * 7 + seed);
      col.set(t < 0.15 ? [1, 0.75, 0.9] : t < 0.3 ? [0.75, 0.85, 1] : [1, 1, 1], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [n, seed, r]);
  return (
    <points geometry={geo}>
      <pointsMaterial size={size * (1 + twinkle)} sizeAttenuation={false} vertexColors transparent opacity={0.95} toneMapped={false} fog={false} />
    </points>
  );
};

// a toon drawn on a canvas each frame, standing in the 3D world (feet at y = 0)
export const ToonSprite: React.FC<{
  draw: (c: CanvasRenderingContext2D) => void;
  position: [number, number, number];
  height?: number;
  glow?: string;
  tint?: string;
  flip?: boolean;
  shadow?: boolean;
  frame: number;
}> = ({ draw, position, height = 3, glow = "rgba(255,140,90,0.9)", tint = "#ffffff", flip, shadow = true, frame }) => {
  const res = useMemo(() => {
    const layer = document.createElement("canvas");
    layer.width = CW;
    layer.height = CH;
    const out = document.createElement("canvas");
    out.width = CW;
    out.height = CH;
    const t = new THREE.CanvasTexture(out);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { layer, out, t };
  }, []);
  const lc = res.layer.getContext("2d")!;
  lc.clearRect(0, 0, CW, CH);
  draw(lc);
  const oc = res.out.getContext("2d")!;
  oc.clearRect(0, 0, CW, CH);
  oc.filter = `drop-shadow(0 0 14px ${glow}) drop-shadow(0 0 30px ${glow})`; // warm rim light, like the reference
  oc.drawImage(res.layer, 0, 0);
  oc.filter = "none";
  res.t.needsUpdate = true;
  void frame;
  const w = (height * CW) / CH;
  const footOff = ((CH - FEET) / CH) * height;
  return (
    <group position={position}>
      {shadow ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={[w * 0.55, w * 0.22, 1]}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial map={glowTex()} color="#000000" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      ) : null}
      <mesh position={[0, height / 2 - footOff, 0]} scale={[flip ? -1 : 1, 1, 1]}>
        <planeGeometry args={[w, height]} />
        <meshBasicMaterial map={res.t} color={tint} transparent alphaTest={0.02} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};
