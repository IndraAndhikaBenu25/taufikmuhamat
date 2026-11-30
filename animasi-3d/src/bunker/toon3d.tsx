// Toon-shaded 3D building blocks: cel shading (3 tones) + black "inverted hull" outlines.
import React, { useContext, useMemo } from "react";

// When true (inside <RealCtx.Provider value>), every Toon/ToonBox renders physically based (realistic) instead of cel-shaded.
export const RealCtx = React.createContext(false);
import * as THREE from "three";

const cache = new Map<string, THREE.Texture>();
export const gradientMap = () => {
  const hit = cache.get("grad");
  if (hit) return hit;
  const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  cache.set("grad", t);
  return t;
};

export const canvasTex = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  cache.set(key, t);
  return t;
};

const h = (n: number) => {
  const x = Math.sin(n * 127.1 + 3.3) * 43758.5453;
  return x - Math.floor(x);
};
export const hash = h;

export const brickTex = () =>
  canvasTex("brick", 512, 512, (c) => {
    c.fillStyle = "#8C6A4A";
    c.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++)
      for (let k = -1; k < 4; k++) {
        const x = k * 160 + (r % 2 ? 80 : 0), y = r * 64;
        const v = 0.85 + h(r * 17 + k) * 0.25;
        c.fillStyle = `rgb(${Math.round(196 * v)},${Math.round(160 * v)},${Math.round(118 * v)})`;
        c.fillRect(x + 4, y + 4, 152, 56);
        c.fillStyle = "rgba(90,60,35,0.18)";
        for (let s = 0; s < 4; s++) {
          c.beginPath();
          c.arc(x + 20 + h(r * 7 + k * 3 + s) * 120, y + 12 + h(r + k + s * 9) * 40, 6 + h(s + r) * 10, 0, 7);
          c.fill();
        }
      }
    c.strokeStyle = "rgba(40,25,15,0.55)";
    c.lineWidth = 3;
    for (let r = 0; r <= 8; r++) { c.beginPath(); c.moveTo(0, r * 64 + 2); c.lineTo(512, r * 64 + 2); c.stroke(); }
  }, [3, 2]);

export const grassTex = () =>
  canvasTex("grass", 512, 512, (c) => {
    c.fillStyle = "#6E9A45";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = h(i) > 0.5 ? "rgba(60,100,40,0.35)" : "rgba(140,180,90,0.25)";
      c.fillRect(h(i * 3) * 512, h(i * 7) * 512, 3, 9);
    }
  }, [30, 30]);

export const concreteTex = () =>
  canvasTex("concrete", 256, 256, (c) => {
    c.fillStyle = "#9A9C98";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(${h(i) > 0.5 ? "60,60,60" : "200,200,200"},0.12)`;
      c.fillRect(h(i * 5) * 256, h(i * 11) * 256, 2 + h(i) * 4, 2 + h(i * 2) * 4);
    }
  }, [2, 2]);

export const woodTex = () =>
  canvasTex("wood", 256, 256, (c) => {
    c.fillStyle = "#9A6B3F";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = `rgba(70,40,20,${0.15 + h(i) * 0.2})`;
      c.lineWidth = 2;
      c.beginPath();
      const y = h(i * 3) * 256;
      c.moveTo(0, y);
      c.bezierCurveTo(80, y + 6, 170, y - 6, 256, y + 2);
      c.stroke();
    }
  }, [1, 1]);

const OUT = "#1B1A1E";

type TP = {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  color: string;
  map?: THREE.Texture;
  ow?: number; // outline as a fraction of size
  children: React.ReactElement; // a geometry element
  emissive?: string;
  noOutline?: boolean;
};

// any shape: toon material + a slightly bigger back-facing black copy (the outline)
export const Toon: React.FC<TP & { rough?: number; metal?: number }> = ({ position, rotation, scale, color, map, ow = 0.045, children, emissive, noOutline, rough = 0.65, metal = 0 }) => {
  const real = useContext(RealCtx);
  if (real)
    return (
      <group position={position} rotation={rotation} scale={scale as never}>
        <mesh castShadow receiveShadow>
          {children}
          <meshStandardMaterial color={color} map={map ?? null} roughness={rough} metalness={metal} emissive={emissive ?? "#000"} emissiveIntensity={emissive ? 0.8 : 0} />
        </mesh>
      </group>
    );
  return (
  <group position={position} rotation={rotation} scale={scale as never}>
    <mesh>
      {children}
      <meshToonMaterial color={color} map={map ?? null} gradientMap={gradientMap()} emissive={emissive ?? "#000"} emissiveIntensity={emissive ? 0.6 : 0} />
    </mesh>
    {noOutline ? null : (
      <mesh scale={1 + ow}>
        {children}
        <meshBasicMaterial color={OUT} side={THREE.BackSide} />
      </mesh>
    )}
  </group>
  );
};

// boxes get an even outline thickness on every side
export const ToonBox: React.FC<{ size: [number, number, number]; position?: [number, number, number]; rotation?: [number, number, number]; color: string; map?: THREE.Texture; t?: number; rough?: number; metal?: number }> = ({ size, position, rotation, color, map, t = 0.03, rough = 0.6, metal = 0.15 }) => {
  const real = useContext(RealCtx);
  if (real)
    return (
      <mesh position={position} rotation={rotation} castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} map={map ?? null} roughness={rough} metalness={metal} />
      </mesh>
    );
  return (
  <group position={position} rotation={rotation}>
    <mesh>
      <boxGeometry args={size} />
      <meshToonMaterial color={color} map={map ?? null} gradientMap={gradientMap()} />
    </mesh>
    <mesh scale={[1 + (2 * t) / size[0], 1 + (2 * t) / size[1], 1 + (2 * t) / size[2]]}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={OUT} side={THREE.BackSide} />
    </mesh>
  </group>
  );
};

// a capsule "limb" from a to b
export const Limb: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r: number; color: string; rings?: number; ringColor?: string }> = ({ a, b, r, color, rings = 0, ringColor }) => {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  return (
    <group position={mid} quaternion={q}>
      <Toon color={color} ow={0.08}>
        <capsuleGeometry args={[r, Math.max(0.01, len - r * 2), 6, 16]} />
      </Toon>
      {Array.from({ length: rings }).map((_, i) => (
        <Toon key={i} color={ringColor ?? color} position={[0, -len / 2 + ((i + 1) * len) / (rings + 1), 0]} rotation={[Math.PI / 2, 0, 0]} ow={0.1}>
          <torusGeometry args={[r * 1.02, r * 0.16, 8, 24]} />
        </Toon>
      ))}
    </group>
  );
};

// a mitten-like toon hand
export const Hand: React.FC<{ position: THREE.Vector3; rotation?: [number, number, number]; s?: number; grip?: number; color?: string }> = ({ position, rotation, s = 1, grip = 0, color = "#E8B48A" }) => (
  <group position={position} rotation={rotation} scale={s}>
    <Toon color={color} scale={[1, 0.75 + grip * 0.15, 1.1]} ow={0.07}>
      <sphereGeometry args={[0.11, 20, 16]} />
    </Toon>
    <Toon color={color} position={[-0.09, 0.03, 0.03]} rotation={[0, 0, 0.6 + grip * 0.5]} ow={0.12}>
      <capsuleGeometry args={[0.035, 0.07, 4, 10]} />
    </Toon>
    {[0, 1, 2, 3].map((i) => (
      <Toon key={i} color={color} position={[-0.045 + i * 0.032, 0.1 - grip * 0.05, 0.02 + grip * 0.05]} rotation={[grip * 1.2, 0, 0]} ow={0.12}>
        <capsuleGeometry args={[0.022, 0.06, 4, 8]} />
      </Toon>
    ))}
  </group>
);

export const useVec = (x: number, y: number, z: number) => useMemo(() => new THREE.Vector3(x, y, z), [x, y, z]);
