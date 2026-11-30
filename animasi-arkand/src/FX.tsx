import React, {useMemo} from 'react';
import * as THREE from 'three';
import {T, rand} from './toon';
import {LIGHTNING, CLOSE_STRIKE, PEEK, LOOK_WINDOW, flashAt} from './timeline';

// ---------- wind-driven rain sheets (big scrolling streak planes) ----------
const streakTex = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, 256, 512);
    for (let i = 0; i < 260; i++) {
      const x = rand(i) * 256;
      const y = rand(i + 500) * 512;
      const l = 20 + rand(i + 900) * 60;
      g.strokeStyle = `rgba(200,215,255,${0.15 + rand(i + 77) * 0.5})`;
      g.lineWidth = 1 + rand(i + 31) * 1.5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - l * 0.3, y + l);
      g.stroke();
    }
    tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };
})();

export const RainSheets: React.FC<{frame: number; cam: THREE.Vector3; yaw: number; gust: number}> = ({frame, cam, yaw, gust}) => {
  const sheets = useMemo(
    () =>
      Array.from({length: 7}).map((_, i) => {
        const t = streakTex().clone();
        t.needsUpdate = true;
        t.repeat.set(3, 2);
        const m = new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, opacity: 0.3, side: THREE.DoubleSide, fog: true});
        return {m, t, d: 5 + i * 3.2, off: (rand(i + 3) - 0.5) * 1.4};
      }),
    [],
  );
  return (
    <group>
      {sheets.map((s, i) => {
        s.t.offset.set(frame * 0.012 * (1 + i * 0.1) + i * 0.37, frame * 0.09 * (1 + i * 0.05));
        s.m.opacity = (0.12 + gust * 0.2) * (0.6 + 0.4 * Math.sin(frame * 0.05 + i));
        const a = yaw + s.off * 0.6;
        const x = cam.x - Math.sin(a) * s.d;
        const z = cam.z - Math.cos(a) * s.d;
        // don't hang sheets inside the terrace / hall
        if (x > -5.5 && x < 5.5 && z < 2.1 && z > -8.5) return null;
        return (
          <mesh key={i} material={s.m} position={[x, cam.y + 2, z]} rotation={[0, a, 0]}>
            <planeGeometry args={[18, 16]} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- low ground mist ----------
const mistTex = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    for (let i = 0; i < 40; i++) {
      const x = 40 + rand(i) * 176;
      const y = 90 + rand(i + 40) * 80;
      const r = 30 + rand(i + 80) * 50;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.18)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
    }
    tex = new THREE.CanvasTexture(c);
    return tex;
  };
})();

export const Mist: React.FC<{frame: number}> = ({frame}) => {
  const mat = useMemo(() => new THREE.SpriteMaterial({map: mistTex(), color: '#93a0c8', transparent: true, opacity: 0.55, depthWrite: false}), []);
  const t = frame / 30;
  return (
    <group>
      {Array.from({length: 18}).map((_, i) => {
        const W = 34;
        const x = ((((rand(i) * W + t * (0.8 + rand(i + 4) * 0.8)) % W) + W) % W) - W / 2;
        const z = 4 + rand(i + 9) * 34;
        return <sprite key={i} material={mat} position={[x, 0.7 + rand(i + 2) * 0.6, z]} scale={[10 + rand(i + 5) * 6, 3, 1]} />;
      })}
    </group>
  );
};

// ---------- water curtain dripping off the terrace roof ----------
export const RoofDrips: React.FC<{frame: number}> = ({frame}) => {
  const {mesh, cols} = useMemo(() => {
    const cols = Array.from({length: 36}).map((_, i) => -5.2 + i * 0.3 + (rand(i) - 0.5) * 0.12);
    const m = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.022, 0.42, 0.022),
      new THREE.MeshBasicMaterial({color: '#cad6f5', transparent: true, opacity: 0.6, depthWrite: false}),
      cols.length * 4,
    );
    m.frustumCulled = false;
    return {mesh: m, cols};
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  const top = 4.95;
  const bottom = 0.55;
  cols.forEach((x, i) => {
    for (let k = 0; k < 4; k++) {
      const sp = 0.16 + rand(i + 40) * 0.05;
      const p = (((frame * sp + k * 1.1 + rand(i) * 4.4) % 4.4) + 4.4) % 4.4;
      d.position.set(x, top - p, 2.05 + rand(i + k) * 0.06);
      d.scale.set(1, 1 + p * 0.4, 1);
      d.updateMatrix();
      mesh.setMatrixAt(i * 4 + k, d.matrix);
    }
  });
  mesh.instanceMatrix.needsUpdate = true;
  void bottom;
  return <primitive object={mesh} />;
};

// ---------- lightning strike on the keep: sparks, debris, glow ----------
export const StrikeFX: React.FC<{frame: number}> = ({frame}) => {
  const L = LIGHTNING[CLOSE_STRIKE];
  const d = frame - L;
  if (d < 0 || d > 90) return null;
  const t = d / 30;
  const origin: [number, number, number] = [0, 15.2, -6];
  const glow = Math.exp(-t * 1.4);
  return (
    <group>
      <pointLight position={[origin[0], origin[1], origin[2] + 2]} color="#ff9a4a" intensity={80 * glow} distance={30} decay={1.5} />
      {Array.from({length: 46}).map((_, i) => {
        const a = rand(i) * Math.PI * 2;
        const sp = 3 + rand(i + 7) * 7;
        const up = 2 + rand(i + 3) * 6;
        const x = origin[0] + Math.cos(a) * sp * t;
        const z = origin[2] + Math.sin(a) * sp * t * 0.6 + sp * t * 0.4;
        const y = origin[1] + up * t - 4.9 * t * t;
        if (y < 0 || t > 1.6 + rand(i) * 0.8) return null;
        const s = 0.06 + rand(i + 11) * 0.06;
        return (
          <mesh key={i} position={[x, y, z]} scale={[s, s, s]}>
            <sphereGeometry args={[1, 6, 4]} />
            <meshBasicMaterial color={i % 3 ? '#ffd36b' : '#ffffff'} fog={false} />
          </mesh>
        );
      })}
      {Array.from({length: 9}).map((_, i) => {
        const a = rand(i + 50) * Math.PI * 2;
        const sp = 1.5 + rand(i + 51) * 3;
        const x = origin[0] + Math.cos(a) * sp * t;
        const z = origin[2] + Math.abs(Math.sin(a)) * sp * t;
        const y = Math.max(0.2, origin[1] - 1 + 3 * t - 4.9 * t * t);
        return (
          <T key={'d' + i} kind="box" args={[0.35, 0.25, 0.3]} color={i % 2 ? '#2f5d62' : '#7d8494'} ol={0.02}
            position={[x, y, z]} rotation={[t * 5 + i, t * 3, t * 4]} />
        );
      })}
      {/* burning ember on the roof */}
      <mesh position={[0.4, 15.4, -3.9]} scale={0.25 + 0.1 * Math.sin(frame * 0.9)}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color="#ff8a3a" transparent opacity={glow} fog={false} />
      </mesh>
    </group>
  );
};

// ---------- the stranger at the gate (cliffhanger) ----------
export const Stranger: React.FC<{frame: number}> = ({frame}) => {
  if (frame < PEEK[0] - 2 || frame > PEEK[1] + 14) return null;
  const flash = flashAt(frame);
  const sway = Math.sin(frame * 0.15) * 0.05;
  return (
    // stands OUTSIDE the gate, seen through the gap the open left door left behind
    <group position={[-0.5, 0, 7.6]} rotation={[0, Math.PI + 0.05, 0]}>
      <T kind="cone" args={[0.5, 2.6, 10]} color="#0c0b12" ol={0.03} position={[0, 1.3, 0]} rotation={[0, 0, sway * 0.3]} />
      <T kind="sphere" args={[0.38, 14, 10]} color="#0c0b12" ol={0.03} position={[0, 2.65, 0]} />
      <T kind="cone" args={[0.45, 0.7, 10]} color="#0c0b12" ol={0.03} position={[0, 3.0, -0.05]} rotation={[-0.25, 0, 0]} />
      {/* glowing eyes */}
      {[-0.12, 0.12].map((x, i) => (
        <mesh key={i} position={[x, 2.66, 0.33]} scale={[0.05, 0.025 + flash * 0.01, 0.02]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#ffe28a" fog={false} />
        </mesh>
      ))}
      {/* lantern held low */}
      <group position={[0.6, 1.15 + sway, 0.25]}>
        <T kind="cyl" args={[0.12, 0.12, 0.3, 6]} color="#ffc46b" emissive="#ff9a2e" ol={0.015} />
        <pointLight color="#ffab52" intensity={7} distance={6} decay={1.6} />
      </group>
    </group>
  );
};

// ---------- something watching from the dark window ----------
export const WindowEyes: React.FC<{frame: number}> = ({frame}) => {
  const a = LOOK_WINDOW[0] + 22;
  const b = LOOK_WINDOW[1] - 12;
  if (frame < a || frame > b) return null;
  const blink = (frame - a) % 40 < 3;
  const fade = Math.min(1, (frame - a) / 6) * Math.min(1, (b - frame) / 4);
  return (
    <group position={[0, 12.1, -3.4]}>
      {[-0.17, 0.17].map((x, i) => (
        <mesh key={i} position={[x, 0, 0]} scale={[0.14, blink ? 0.012 : 0.07, 0.02]}>
          <sphereGeometry args={[1, 10, 6]} />
          <meshBasicMaterial color="#ffe28a" transparent opacity={fade} fog={false} />
        </mesh>
      ))}
    </group>
  );
};
