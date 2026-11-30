import React, {useMemo} from 'react';
import * as THREE from 'three';
import {T, rand, toonMat} from './toon';
import {LIGHTNING, lerp} from './timeline';

// ---------------- sky dome with drifting toon storm clouds ----------------
const skyVert = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
}`;
const skyFrag = /* glsl */ `
uniform float uTime; uniform float uFlash;
varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5;} return v; }
void main(){
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -0.1, 1.0);
  vec3 zen = vec3(0.035,0.045,0.10);
  vec3 hor = vec3(0.20,0.15,0.28);
  vec3 col = mix(hor, zen, smoothstep(0.0, 0.55, h));
  // city glow (pink) toward -x/-z
  float city = pow(max(0.0, dot(normalize(vec3(d.x,0.0,d.z)), normalize(vec3(-0.7,0.0,-0.7)))), 3.0) + pow(max(0.0, dot(normalize(vec3(d.x,0.0,d.z)), vec3(0.0,0.0,1.0))), 4.0);
  col += vec3(0.55,0.28,0.16) * city * smoothstep(0.3, 0.0, h) * 0.55; // torch glow of the capital
  // clouds
  vec2 uv = d.xz / (h + 0.25) * 1.6 + vec2(uTime*0.09, uTime*0.025);
  float c = fbm(uv) + 0.5*fbm(uv*2.7 - uTime*0.05);
  float band = c > 0.95 ? 1.0 : (c > 0.72 ? 0.6 : 0.0);
  vec3 cloudCol = mix(vec3(0.07,0.08,0.14), vec3(0.17,0.18,0.28), band > 0.9 ? 1.0 : 0.0);
  col = mix(col, cloudCol, band * smoothstep(-0.02, 0.15, h));
  // flash
  col += uFlash * (vec3(0.55,0.6,0.85) * (0.4 + band) );
  gl_FragColor = vec4(col, 1.0);
}`;

export const Sky: React.FC<{time: number; flash: number}> = ({time, flash}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        uniforms: {uTime: {value: 0}, uFlash: {value: 0}},
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  );
  mat.uniforms.uTime.value = time;
  mat.uniforms.uFlash.value = flash;
  return (
    <mesh material={mat} renderOrder={-10}>
      <sphereGeometry args={[400, 48, 24]} />
    </mesh>
  );
};

// ---------------- lightning bolt sprite ----------------
const boltTex = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 1024;
    const g = c.getContext('2d')!;
    const pts: [number, number][] = [[128, 0]];
    let x = 128;
    for (let y = 60; y <= 1024; y += 60) {
      x += (rand(y) - 0.5) * 110;
      pts.push([x, y]);
    }
    const draw = (w: number, col: string) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.lineJoin = 'round';
      g.beginPath();
      pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.stroke();
      // branch
      g.beginPath();
      g.moveTo(pts[5][0], pts[5][1]);
      g.lineTo(pts[5][0] + 70, pts[5][1] + 90);
      g.lineTo(pts[5][0] + 60, pts[5][1] + 190);
      g.stroke();
    };
    draw(34, 'rgba(160,170,255,0.35)');
    draw(14, '#c9d3ff');
    draw(5, '#ffffff');
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
})();

export const Bolt: React.FC<{frame: number}> = ({frame}) => {
  let vis = -1;
  LIGHTNING.forEach((L, i) => {
    const d = frame - L;
    if (d >= 0 && d <= 6 && d !== 3 && d !== 4) vis = i;
  });
  if (vis < 0) return null;
  const pos: [number, number, number][] = [
    [-12, 30, -40],
    [16, 30, -60],
    [0, 15.6 + 26, -6],
    [-10, 30, 70],
    [12, 30, 75],
  ];
  return (
    <sprite position={pos[vis]} scale={vis === 2 ? [9, 52, 1] : [14, 56, 1]}>
      <spriteMaterial map={boltTex()} transparent depthWrite={false} fog={false} />
    </sprite>
  );
};

// ---------------- distant city at the edge of town ----------------
const windowTex = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = '#151827';
    g.fillRect(0, 0, 128, 256);
    for (let y = 8; y < 256; y += 20)
      for (let x = 8; x < 128; x += 20) {
        const r = rand(x * 13 + y * 7);
        if (r > 0.55) {
          g.fillStyle = r > 0.9 ? '#ff9ad0' : r > 0.75 ? '#ffd27a' : '#f2b35b';
          g.fillRect(x, y, 9, 11);
        }
      }
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };
})();

// medieval capital of the kingdom: houses with steep roofs, towers, a city wall and a royal castle
const houseTex = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#3a2c2a';
    g.fillRect(0, 0, 128, 128);
    // timber frame
    g.strokeStyle = '#1e1416';
    g.lineWidth = 5;
    g.strokeRect(2, 2, 124, 124);
    g.beginPath();
    g.moveTo(0, 64); g.lineTo(128, 64);
    g.moveTo(64, 0); g.lineTo(64, 128);
    g.moveTo(0, 0); g.lineTo(64, 64);
    g.stroke();
    // small arched windows, a few lit by candles
    for (const [x, y, k] of [[22, 26, 1], [88, 26, 0], [22, 88, 0], [88, 88, 1]] as const) {
      g.fillStyle = k ? '#ffb85a' : '#140f14';
      g.beginPath();
      g.moveTo(x, y + 22); g.lineTo(x, y + 8); g.arc(x + 9, y + 8, 9, Math.PI, 0); g.lineTo(x + 18, y + 22);
      g.fill();
    }
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };
})();

type House = {x: number; z: number; w: number; h: number; d: number; ry: number; tower: boolean};
export const City: React.FC = () => {
  const houses = useMemo(() => {
    const out: House[] = [];
    for (let i = 0; i < 90; i++) {
      // behind-left of the palace, plus the part of the capital Arkand came from (behind him)
      const a = i < 55 ? -2.0 - rand(i) * 1.6 : 1.15 + rand(i) * 0.9;
      const r = i < 55 ? 45 + rand(i + 9) * 45 : 70 + rand(i + 9) * 40;
      const tower = rand(i + 77) > 0.9;
      out.push({x: Math.cos(a) * r, z: Math.sin(a) * r, w: tower ? 3 : 3 + rand(i + 3) * 3.5, h: tower ? 13 + rand(i + 5) * 9 : 4.5 + rand(i + 5) * 5,
        d: tower ? 3 : 3 + rand(i + 1) * 3, ry: rand(i + 2) * 1.5, tower});
    }
    return out;
  }, []);
  const mats = useMemo(
    () =>
      houses.map((b) => {
        const t = houseTex().clone();
        t.repeat.set(Math.max(1, Math.round(b.w / 2.5)), Math.max(1, Math.round(b.h / 2.6)));
        t.needsUpdate = true;
        return new THREE.MeshBasicMaterial({map: t, color: '#d8c8c0'});
      }),
    [houses],
  );
  const roofA = useMemo(() => new THREE.MeshBasicMaterial({color: '#4a2622'}), []);
  const roofB = useMemo(() => new THREE.MeshBasicMaterial({color: '#2c3440'}), []);
  const stone = useMemo(() => new THREE.MeshBasicMaterial({color: '#4a302a'}), []);
  const flag = useMemo(() => new THREE.MeshBasicMaterial({color: '#b3263a', side: THREE.DoubleSide}), []);
  const torch = useMemo(() => new THREE.MeshBasicMaterial({color: '#ffb04a', fog: false}), []);
  // city wall segments in front of each cluster
  const walls = [
    {a0: -2.05, a1: -3.55, r: 40},
    {a0: 1.1, a1: 2.1, r: 64},
  ];
  return (
    <group>
      {houses.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]} rotation={[0, b.ry, 0]}>
          {b.tower ? (
            <>
              <mesh position={[0, b.h / 2, 0]} material={stone}>
                <cylinderGeometry args={[1.6, 1.8, b.h, 12]} />
              </mesh>
              <mesh position={[0, b.h + 2.2, 0]} material={i % 2 ? roofA : roofB}>
                <coneGeometry args={[2.2, 4.4, 12]} />
              </mesh>
              <mesh position={[0.9, b.h + 5, 0]} material={flag}>
                <planeGeometry args={[1.6, 0.9]} />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[0, b.h / 2, 0]} material={mats[i]}>
                <boxGeometry args={[b.w, b.h, b.d]} />
              </mesh>
              <mesh position={[0, b.h + b.w * 0.42, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, b.d / b.w]} material={i % 3 ? roofA : roofB}>
                <coneGeometry args={[b.w * 0.78, b.w * 0.85, 4]} />
              </mesh>
              {i % 4 === 0 ? (
                <mesh position={[b.w * 0.25, b.h + b.w * 0.55, 0]} material={stone}>
                  <boxGeometry args={[0.5, 1.6, 0.5]} />
                </mesh>
              ) : null}
            </>
          )}
        </group>
      ))}
      {walls.map((w, k) =>
        Array.from({length: 26}).map((_, j) => {
          const a = lerp(w.a0, w.a1, j / 25);
          const x = Math.cos(a) * w.r;
          const z = Math.sin(a) * w.r;
          const seg = (Math.abs(w.a1 - w.a0) * w.r) / 25 + 0.4;
          const gateTower = j % 8 === 0;
          return (
            <group key={`${k}-${j}`} position={[x, 0, z]} rotation={[0, -a + Math.PI / 2, 0]}>
              <mesh position={[0, 1.6, 0]} material={stone}>
                <boxGeometry args={[seg, 3.2, 1.2]} />
              </mesh>
              {gateTower ? (
                <>
                  <mesh position={[0, 4.5, 0]} material={stone}>
                    <boxGeometry args={[3, 9, 3]} />
                  </mesh>
                  <mesh position={[0, 10.5, 0]} rotation={[0, Math.PI / 4, 0]} material={roofA}>
                    <coneGeometry args={[2.6, 3.2, 4]} />
                  </mesh>
                  <mesh position={[0, 7.0, 1.6]} material={torch}>
                    <sphereGeometry args={[0.35, 6, 4]} />
                  </mesh>
                </>
              ) : (
                <mesh position={[0, 3.5, 0]} material={stone}>
                  <boxGeometry args={[seg * 0.5, 0.6, 1.2]} />
                </mesh>
              )}
            </group>
          );
        }),
      )}
      {/* the royal castle of the capital, far away on a hill */}
      <group position={[-70, 0, -95]}>
        <mesh position={[0, 3, 0]} material={stone}>
          <cylinderGeometry args={[22, 28, 6, 16]} />
        </mesh>
        <mesh position={[0, 14, 0]} material={stone}>
          <boxGeometry args={[18, 16, 12]} />
        </mesh>
        {[-10, 10, -4, 4].map((x, i) => (
          <group key={i} position={[x, 0, i < 2 ? 4 : -6]}>
            <mesh position={[0, 16 + i * 3, 0]} material={stone}>
              <cylinderGeometry args={[2.2, 2.4, 32 + i * 6, 12]} />
            </mesh>
            <mesh position={[0, 35 + i * 6, 0]} material={roofA}>
              <coneGeometry args={[3, 7, 12]} />
            </mesh>
            <mesh position={[1.2, 40 + i * 6, 0]} material={flag}>
              <planeGeometry args={[2.4, 1.3]} />
            </mesh>
            <mesh position={[0, 22 + i * 3, 2.3]} material={torch}>
              <boxGeometry args={[0.8, 1.4, 0.1]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

// ---------------- ground, path, puddles ----------------
export const Ground: React.FC<{frame: number}> = ({frame}) => {
  const puddles = useMemo(
    () =>
      Array.from({length: 22}).map((_, i) => ({
        x: (rand(i) - 0.5) * 12,
        z: 8 + rand(i + 30) * 20,
        r: 0.5 + rand(i + 60) * 1.1,
      })),
    [],
  );
  const puddleMat = useMemo(() => new THREE.MeshBasicMaterial({color: '#3c4a6a'}), []);
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({color: '#9fb2d8', transparent: true, opacity: 0.55}), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={toonMat('#2c3833')}>
        <planeGeometry args={[600, 600]} />
      </mesh>
      {/* muddy path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.005, 16]} material={toonMat('#4a4038')}>
        <planeGeometry args={[2.8, 22]} />
      </mesh>
      {Array.from({length: 30}).map((_, i) => (
        <T key={i} kind="box" args={[0.6 + rand(i) * 0.4, 0.06, 0.45 + rand(i + 3) * 0.3]} color={i % 3 ? '#6b707c' : '#80858f'} ol={0.02}
          position={[0.2 + (rand(i + 11) - 0.5) * 1.8, 0.03, 7.4 + i * 0.7]} rotation={[0, rand(i + 5) * 1.5, 0]} />
      ))}
      {puddles.map((p, i) => {
        const ringT = ((frame * 0.035 + rand(i + 99)) % 1 + 1) % 1;
        return (
          <group key={i} position={[p.x, 0.012, p.z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} material={puddleMat} scale={[p.r, p.r * 0.7, 1]}>
              <circleGeometry args={[1, 24]} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} material={ringMat} scale={[p.r * ringT * 0.9, p.r * ringT * 0.63, 1]}>
              <ringGeometry args={[0.85, 1, 24]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

// ---------------- swaying trees, grass ----------------
const DeadTree: React.FC<{x: number; z: number; s: number; sway: number; seed: number}> = ({x, z, s, sway, seed}) => (
  <group position={[x, 0, z]} scale={s} rotation={[0, rand(seed) * 6, sway * 0.6]}>
    <T kind="cyl" args={[0.18, 0.35, 4.5, 10]} color="#3b2f2d" ol={0.05} position={[0, 2.25, 0]} />
    {[0, 1, 2, 3].map((i) => (
      <group key={i} position={[0, 2.6 + i * 0.5, 0]} rotation={[rand(seed + i) * 0.6 - 0.3, i * 1.7, 0.9 + sway * (1 + i * 0.4)]}>
        <T kind="cyl" args={[0.05, 0.12, 1.8 - i * 0.2, 8]} color="#3b2f2d" ol={0.04} position={[0, 0.85, 0]} />
      </group>
    ))}
  </group>
);

const Bush: React.FC<{x: number; z: number; s: number; sway: number}> = ({x, z, s, sway}) => (
  <group position={[x, 0, z]} scale={s} rotation={[0, 0, sway]}>
    <T kind="cyl" args={[0.15, 0.22, 1.4, 8]} color="#3b2f2d" ol={0.04} position={[0, 0.7, 0]} />
    <T kind="cone" args={[1.3, 2.0, 9]} color="#2f5440" ol={0.05} position={[0, 1.9, 0]} />
    <T kind="cone" args={[1.0, 1.7, 9]} color="#386a4b" ol={0.05} position={[0, 2.7, 0]} rotation={[0, 0, sway * 0.8]} />
    <T kind="cone" args={[0.65, 1.3, 9]} color="#40795a" ol={0.05} position={[0, 3.4, 0]} rotation={[0, 0, sway * 1.4]} />
  </group>
);

export const Trees: React.FC<{frame: number; gust: number}> = ({frame, gust}) => {
  const t = frame / 30;
  const sw = (k: number) => -(0.06 + gust * 0.1) - Math.sin(t * 2.2 + k) * (0.04 + gust * 0.05);
  return (
    <group>
      <DeadTree x={-5.5} z={13} s={1} sway={sw(0)} seed={1} />
      <DeadTree x={-7.5} z={16} s={1.2} sway={sw(1)} seed={2} />
      <DeadTree x={-9.5} z={20} s={1.1} sway={sw(2)} seed={3} />
      <DeadTree x={11} z={9} s={1.3} sway={sw(3)} seed={4} />
      <Bush x={-4} z={8.5} s={0.9} sway={sw(4)} />
      <Bush x={4.5} z={10.5} s={1.1} sway={sw(5)} />
      <Bush x={-8} z={26} s={1.3} sway={sw(6)} />
      <Bush x={13} z={20} s={1.2} sway={sw(7)} />
      <Bush x={-12} z={4} s={1.5} sway={sw(8)} />
      <Bush x={13} z={2} s={1.4} sway={sw(9)} />
      <Bush x={-3.6} z={4.0} s={0.6} sway={sw(10)} />
      <Bush x={3.4} z={4.5} s={0.55} sway={sw(11)} />
      {Array.from({length: 46}).map((_, i) => {
        const x = (rand(i + 200) - 0.5) * 14;
        const z = 3.5 + rand(i + 300) * 24;
        if (Math.abs(x - 0.2) < 1.5 && z > 6.5) return null;
        return (
          <T key={i} kind="cone" args={[0.09, 0.55, 5]} color={i % 2 ? '#4a7a45' : '#3a6338'} ol={0.015}
            position={[x, 0.25, z]} rotation={[0, 0, sw(i) * 3]} />
        );
      })}
    </group>
  );
};

// ---------------- rain (instanced streaks) ----------------
const RAIN_N = 2600;
export const Rain: React.FC<{frame: number; center: THREE.Vector3; wind: number; cam: [number, number, number]}> = ({frame, center, wind, cam}) => {
  const {mesh, seeds} = useMemo(() => {
    const geo = new THREE.BoxGeometry(0.01, 0.6, 0.01);
    const mat = new THREE.MeshBasicMaterial({color: '#b9c8ec', transparent: true, opacity: 0.42, depthWrite: false});
    const m = new THREE.InstancedMesh(geo, mat, RAIN_N);
    m.frustumCulled = false;
    const s = Array.from({length: RAIN_N}).map((_, i) => [rand(i), rand(i + 7777), rand(i + 3333), 0.8 + rand(i + 999) * 0.5]);
    return {mesh: m, seeds: s};
  }, []);
  const W = 26;
  const H = 16;
  const tilt = 0.32 + wind * 0.15;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const t = frame / 30;
  for (let i = 0; i < RAIN_N; i++) {
    const [a, b, c, sp] = seeds[i];
    const fall = t * 22 * sp;
    let y = (((c * H - fall) % H) + H) % H;
    const xBase = a * W + (H - y) * Math.tan(tilt);
    const x = center.x + ((((xBase - center.x + W / 2) % W) + W) % W) - W / 2;
    const z = center.z + ((((b * W - center.z + W / 2) % W) + W) % W) - W / 2;
    y = center.y - 4 + y;
    let hidden = y < 0;
    if (x > -5.3 && x < 5.3 && z > -2.2 && z < 2.0 && y < 6.2) hidden = true; // under terrace roof
    if (x > -6.7 && x < 6.7 && z < -2.0 && z > -8.2 && y < 8) hidden = true; // inside hall
    if (Math.hypot(x - cam[0], y - cam[1], z - cam[2]) < 1.1) hidden = true;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, -tilt);
    dummy.scale.setScalar(hidden ? 0 : 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ---------------- splashes around the focus ----------------
export const Splashes: React.FC<{frame: number; center: THREE.Vector3}> = ({frame, center}) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({color: '#c7d5f2', transparent: true, opacity: 0.7, depthWrite: false}), []);
  const geo = useMemo(() => new THREE.RingGeometry(0.7, 1, 12), []);
  return (
    <group>
      {Array.from({length: 60}).map((_, i) => {
        const cycle = 14 + Math.floor(rand(i) * 10);
        const k = Math.floor((frame + rand(i + 5) * cycle) / cycle);
        const p = ((frame + rand(i + 5) * cycle) % cycle) / cycle;
        const x = center.x + (rand(i * 31 + k) - 0.5) * 12;
        const z = center.z + (rand(i * 17 + k * 3) - 0.5) * 12;
        if (x > -5.3 && x < 5.3 && z > -2.2 && z < 2.0) return null;
        if (z < -2 && Math.abs(x) < 7) return null;
        const y = z < 3.0 && z > 1.4 && Math.abs(x + 0.4) < 1.8 ? 0.6 : 0.02;
        const s = 0.05 + p * 0.22;
        return <mesh key={i} geometry={geo} material={mat} position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[s, s, s]} />;
      })}
    </group>
  );
};

// ---------------- blowing leaves ----------------
export const Leaves: React.FC<{frame: number; center: THREE.Vector3; gust: number; cam: [number, number, number]}> = ({frame, center, gust, cam}) => {
  const t = frame / 30;
  return (
    <group>
      {Array.from({length: 26}).map((_, i) => {
        const sp = 3 + rand(i) * 3 + gust * 3;
        const W = 18;
        const xRaw = rand(i + 1) * W + t * sp;
        const x = center.x + ((((xRaw - center.x + W / 2) % W) + W) % W) - W / 2;
        const z = center.z + (rand(i + 2) - 0.5) * 10;
        const y = 0.4 + rand(i + 3) * 3 + Math.sin(t * 3 + i) * 0.4;
        if (Math.hypot(x - cam[0], y - cam[1], z - cam[2]) < 1.8) return null;
        return (
          <T key={i} kind="box" args={[0.14, 0.02, 0.09]} color={i % 3 ? '#8a6a2f' : '#a3542e'} ol={0.008}
            position={[x, y, z]} rotation={[t * 6 + i, t * 4 + i * 2, t * 5]} />
        );
      })}
    </group>
  );
};

// ---------------- lantern on terrace pillar ----------------
export const Lantern: React.FC<{frame: number; gust: number}> = ({frame, gust}) => {
  const t = frame / 30;
  const swing = Math.sin(t * 2.6) * (0.12 + gust * 0.12);
  const flick = 0.85 + Math.sin(t * 17) * 0.06 + Math.sin(t * 31 + 1) * 0.05 + (rand(Math.floor(frame / 2)) - 0.5) * 0.12;
  return (
    <group position={[-1.9, 4.45, 1.45]} rotation={[swing, 0, swing * 0.5]}>
      <T kind="cyl" args={[0.015, 0.015, 0.6, 6]} color="#2b2d36" ol={0} position={[0, -0.3, 0]} />
      <group position={[0, -0.8, 0]}>
        <T kind="cone" args={[0.24, 0.2, 6]} color="#2b2d36" ol={0.02} position={[0, 0.3, 0]} />
        <T kind="cyl" args={[0.17, 0.17, 0.4, 6]} color="#ffc46b" emissive="#ff9a2e" ol={0.02} />
        <T kind="box" args={[0.36, 0.05, 0.36]} color="#2b2d36" ol={0.015} position={[0, -0.22, 0]} />
        <pointLight color="#ffab52" intensity={9 * flick} distance={9} decay={1.6} position={[0, 0, 0.3]} />
      </group>
    </group>
  );
};
