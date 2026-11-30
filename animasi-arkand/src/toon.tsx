import React, {useMemo} from 'react';
import * as THREE from 'three';

// 3-band toon ramp
let ramp: THREE.DataTexture | null = null;
export const getRamp = () => {
  if (ramp) return ramp;
  const data = new Uint8Array([60, 60, 60, 255, 150, 150, 150, 255, 255, 255, 255, 255]);
  ramp = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  ramp.minFilter = THREE.NearestFilter;
  ramp.magFilter = THREE.NearestFilter;
  ramp.generateMipmaps = false;
  ramp.needsUpdate = true;
  return ramp;
};

const toonCache = new Map<string, THREE.MeshToonMaterial>();
export const toonMat = (color: string, emissive = '#000000', side: THREE.Side = THREE.FrontSide) => {
  const key = `${color}|${emissive}|${side}`;
  let m = toonCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({color, gradientMap: getRamp(), emissive, side});
    toonCache.set(key, m);
  }
  return m;
};

// red / brown brick texture (cached per repeat)
let brickCanvas: HTMLCanvasElement | null = null;
const brickBase = () => {
  if (brickCanvas) return brickCanvas;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#4a2a20';
  g.fillRect(0, 0, 256, 256);
  const cols = ['#a8452c', '#94402a', '#b5573a', '#7c3b28', '#8a4a30', '#a3613f', '#6e3524', '#b0482f'];
  const bh = 32;
  for (let r = 0; r < 8; r++) {
    const off = r % 2 ? 32 : 0;
    for (let x = -64; x < 256; x += 64) {
      const k = Math.floor(rand(r * 31 + x) * cols.length);
      g.fillStyle = cols[k];
      g.fillRect(x + off + 3, r * bh + 3, 58, bh - 6);
      // worn highlight / grime
      g.fillStyle = 'rgba(255,220,190,0.10)';
      g.fillRect(x + off + 3, r * bh + 3, 58, 5);
      if (rand(r * 7 + x) > 0.7) {
        g.fillStyle = 'rgba(20,10,8,0.25)';
        g.fillRect(x + off + 10, r * bh + 12, 30, 10);
      }
    }
  }
  brickCanvas = c;
  return c;
};
const brickCache = new Map<string, THREE.MeshToonMaterial>();
export const brickMat = (rx: number, ry: number, tint = '#ffffff') => {
  const key = `${rx.toFixed(1)}|${ry.toFixed(1)}|${tint}`;
  let m = brickCache.get(key);
  if (!m) {
    const t = new THREE.CanvasTexture(brickBase());
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(0.5, rx), Math.max(0.5, ry));
    m = new THREE.MeshToonMaterial({map: t, color: tint, gradientMap: getRamp()});
    brickCache.set(key, m);
  }
  return m;
};

export const INK = '#16121f';
let inkMat: THREE.MeshBasicMaterial | null = null;
export const outlineMat = () => {
  if (!inkMat) inkMat = new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide});
  return inkMat;
};

type Kind = 'box' | 'sphere' | 'capsule' | 'cyl' | 'cone' | 'torus';

const makeGeo = (kind: Kind, a: number[], t: number): THREE.BufferGeometry => {
  switch (kind) {
    case 'box':
      return new THREE.BoxGeometry(a[0] + 2 * t, a[1] + 2 * t, a[2] + 2 * t);
    case 'sphere':
      return new THREE.SphereGeometry(a[0] + t, a[1] ?? 24, a[2] ?? 16, 0, Math.PI * 2, 0, a[3] ?? Math.PI);
    case 'capsule':
      return new THREE.CapsuleGeometry(a[0] + t, a[1], 6, 16);
    case 'cyl':
      return new THREE.CylinderGeometry(a[0] + t, a[1] + t, a[2] + 2 * t, a[3] ?? 18);
    case 'cone':
      return new THREE.ConeGeometry(a[0] + t * 1.4, a[1] + 2.2 * t, a[2] ?? 18);
    case 'torus':
      return new THREE.TorusGeometry(a[0], a[1] + t, 8, a[2] ?? 24, a[3] ?? Math.PI * 2);
  }
};

export type TProps = {
  kind: Kind;
  args: number[];
  color: string;
  emissive?: string;
  ol?: number; // outline thickness (world units); 0 = none
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  doubleSide?: boolean;
  brick?: boolean | string; // true or a tint colour
  children?: React.ReactNode;
};

export const T: React.FC<TProps> = ({kind, args, color, emissive, ol = 0.03, position, rotation, scale, doubleSide, brick, children}) => {
  const key = args.join(',');
  const geo = useMemo(() => makeGeo(kind, args, 0), [kind, key]);
  const oGeo = useMemo(() => (ol > 0 ? makeGeo(kind, args, ol) : null), [kind, key, ol]);
  const tint = typeof brick === 'string' ? brick : '#ffffff';
  const mat = brick
    ? kind === 'cyl'
      ? brickMat((2 * Math.PI * args[0]) / 2.4, args[2] / 1.6, tint)
      : brickMat(args[0] / 2.4, args[1] / 1.6, tint)
    : toonMat(color, emissive, doubleSide ? THREE.DoubleSide : THREE.FrontSide);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={mat} />
      {oGeo ? <mesh geometry={oGeo} material={outlineMat()} /> : null}
      {children}
    </group>
  );
};

// deterministic pseudo random
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
