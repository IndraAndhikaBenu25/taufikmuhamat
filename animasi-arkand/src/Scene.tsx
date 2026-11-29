import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Arkand, Pose} from './Arkand';
import {Palace} from './Palace';
import {Bolt, City, Ground, Lantern, Leaves, Rain, Sky, Splashes, Trees} from './World';
import {
  ASLEEP, LOCK_BREAK, PUSH1, PUSH2, SHAKE, SIT, TURN, YAWN,
  charAt, clamp, gustAt, easeInOut, easeOut, flashAt, lerp, range, smooth,
} from './timeline';

type V3 = [number, number, number];
const v = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// facing angle (model faces +z)
const facingAt = (f: number) => {
  if (f >= TURN[0]) return lerp(Math.PI, 0.12, easeInOut(range(f, TURN[0], TURN[1])));
  for (let k = Math.floor(f); k >= 0; k--) {
    const a = charAt(k);
    const b = charAt(k + 1);
    if (Math.hypot(b.x - a.x, b.z - a.z) > 0.004) return Math.atan2(b.x - a.x, b.z - a.z);
  }
  return Math.PI;
};

const poseAt = (f: number): {pose: Pose; pos: V3; rotY: number} => {
  const c = charAt(f);
  const time = f / 30;
  const gust = gustAt(f);
  let walkAmt = c.walkAmt;
  let phase = c.phase;
  const sw = Math.sin(phase) * walkAmt;
  const pose: Pose = {
    phase, walkAmt,
    hunch: 0.26,
    armL: [-sw * 0.55, 0.12],
    armR: [sw * 0.55, 0.12],
    headX: 0.08, headZ: 0,
    eyeOpen: 0.62, mouth: 0, sit: 0, shake: 0, time, gust,
  };
  // blinking
  const bl = f % 83;
  if (bl < 4) pose.eyeOpen *= 0.15;

  // S2: shield face from the wind with right arm
  if (f < 335) {
    const up = smooth(range(f, 160, 180)) * (1 - smooth(range(f, 300, 322)));
    pose.armR = [lerp(sw * 0.55, -2.05 + Math.sin(time * 5) * 0.06, up), lerp(0.12, -0.55, up)];
    pose.hunch = 0.3 + Math.sin(phase * 2) * 0.02;
    pose.headX = 0.12 + up * 0.08;
  }
  // S3: at the gate
  const reach = (a: number, b: number) => smooth(range(f, a - 12, a)) * (1 - smooth(range(f, b, b + 10)));
  const p1 = reach(PUSH1[0], PUSH1[1]);
  const p2 = reach(PUSH2[0], PUSH2[1]);
  const push = Math.max(p1, p2);
  if (f >= 320 && f < 520) {
    const jig = Math.sin(f * 2.3) * 0.06 * push;
    pose.armL = [lerp(pose.armL[0], -1.5 + jig, push), lerp(0.12, -0.05, push)];
    pose.armR = [lerp(pose.armR[0], -1.5 - jig, push), lerp(0.12, -0.05, push)];
    pose.hunch = lerp(0.24, 0.42, push) + Math.sin(f * 2.3) * 0.03 * push;
    // slump & sigh between pushes
    const slump = smooth(range(f, 385, 400)) * (1 - smooth(range(f, 428, 440)));
    pose.hunch += slump * 0.06;
    pose.headX = 0.08 + slump * 0.14 - push * 0.1;
    pose.eyeOpen = lerp(pose.eyeOpen, 0.4, slump);
    pose.mouth = slump * 0.25 * Math.max(0, Math.sin(range(f, 400, 425) * Math.PI));
    // startled when the gate flies open
    const st = smooth(range(f, LOCK_BREAK, LOCK_BREAK + 6)) * (1 - smooth(range(f, 492, 512)));
    pose.hunch = lerp(pose.hunch, -0.08, st);
    pose.armL = [lerp(pose.armL[0], -0.9, st), lerp(pose.armL[1], 0.6, st)];
    pose.armR = [lerp(pose.armR[0], -0.9, st), lerp(pose.armR[1], 0.6, st)];
    pose.eyeOpen = lerp(pose.eyeOpen, 1.25, st);
    pose.mouth = Math.max(pose.mouth, st * 0.45);
    pose.headX -= st * 0.12;
  }
  // shake off the rain on the terrace
  const sh = smooth(range(f, SHAKE[0], SHAKE[0] + 5)) * (1 - smooth(range(f, SHAKE[1] - 5, SHAKE[1])));
  if (sh > 0) {
    pose.shake = sh;
    pose.armL = [lerp(pose.armL[0], -0.3, sh), lerp(pose.armL[1], 0.7 + Math.sin(f * 1.9) * 0.2, sh)];
    pose.armR = [lerp(pose.armR[0], -0.3, sh), lerp(pose.armR[1], 0.7 + Math.cos(f * 1.9) * 0.2, sh)];
    pose.headZ = Math.sin(f * 1.9) * 0.18 * sh;
    pose.eyeOpen = lerp(pose.eyeOpen, 0.12, sh);
    pose.hunch = lerp(pose.hunch, 0.1, sh);
  }
  if (f > SHAKE[1]) pose.hunch = 0.2;
  // turning steps
  if (f >= TURN[0] && f <= TURN[1] + 4) {
    const k = Math.sin(range(f, TURN[0], TURN[1] + 4) * Math.PI);
    walkAmt = 0.45 * k;
    phase = (f - TURN[0]) * 0.32;
    pose.walkAmt = walkAmt;
    pose.phase = phase;
    const s2 = Math.sin(phase) * walkAmt;
    pose.armL = [-s2 * 0.5, 0.12];
    pose.armR = [s2 * 0.5, 0.12];
  }
  // sit down against the wall
  const s = smooth(range(f, SIT[0], SIT[1]));
  if (f >= SIT[0]) {
    pose.sit = s;
    pose.hunch = lerp(0.2, -0.16, s);
    pose.armL = [lerp(pose.armL[0], -0.75, s), lerp(0.12, 0.18, s)];
    pose.armR = [lerp(pose.armR[0], -0.75, s), lerp(0.12, 0.18, s)];
    pose.eyeOpen = lerp(pose.eyeOpen, 0.5, s);
  }
  // yawn + stretch
  if (f >= YAWN[0] - 10 && f < YAWN[1] + 15) {
    const y = Math.sin(clamp(range(f, YAWN[0], YAWN[1])) * Math.PI);
    const st = smooth(range(f, YAWN[0], YAWN[0] + 14)) * (1 - smooth(range(f, YAWN[1] - 6, YAWN[1] + 12)));
    pose.mouth = y;
    pose.eyeOpen = lerp(pose.eyeOpen, 0.1, y);
    pose.headX = -0.28 * y;
    pose.armL = [lerp(pose.armL[0], -2.85, st), lerp(pose.armL[1], -0.25, st)];
    pose.armR = [lerp(pose.armR[0], -2.85, st), lerp(pose.armR[1], -0.25, st)];
    pose.hunch -= 0.1 * st;
  }
  // heavy eyes, nodding off
  if (f >= YAWN[1] + 5) {
    const k = range(f, YAWN[1] + 5, ASLEEP);
    const droop = [0.55, 0.3, 0.5, 0.18, 0.35, 0.05, 0];
    const idx = k * (droop.length - 1);
    const i0 = Math.floor(idx);
    const e = lerp(droop[i0], droop[Math.min(droop.length - 1, i0 + 1)], smooth(idx - i0));
    pose.eyeOpen = f >= ASLEEP ? 0 : e;
    const nod = f < 945 ? smooth(range(f, 920, 940)) * 0.3 * (1 - smooth(range(f, 940, 946))) : smooth(range(f, 950, ASLEEP + 10)) * 0.32;
    pose.headX = nod;
    pose.headZ = smooth(range(f, 950, ASLEEP + 15)) * 0.3;
    pose.mouth = f > ASLEEP ? 0.12 + Math.sin(time * 1.6) * 0.04 : 0;
    pose.hunch = -0.16 + (f > ASLEEP ? Math.sin(time * 1.6) * 0.025 : 0) + smooth(range(f, 950, ASLEEP)) * 0.06;
    pose.armL = [-0.75, 0.22];
    pose.armR = [-0.75, 0.22];
  }

  const sitBack = s * -0.42;
  const pos: V3 = [c.x, c.y, c.z + sitBack];
  return {pose, pos, rotY: facingAt(f)};
};

// ---------------- camera ----------------
const camAt = (f: number): {pos: V3; look: V3} => {
  const c = charAt(f);
  const cp: V3 = [c.x, c.y, c.z];
  if (f < 150) {
    const t = easeInOut(f / 150);
    return {pos: v([17, 11, 37], [9.5, 5.8, 27], t), look: v([0, 4.5, 0], [0, 3.6, 4], t)};
  }
  if (f < 240) return {pos: add(cp, [1.7, 2.1, -4.4]), look: add(cp, [0, 2.0, 0])};
  if (f < 330) {
    const t = smooth(range(f, 240, 330));
    return {pos: add(cp, [-1.5, 2.7, 5.0 - t * 0.8]), look: v(add(cp, [0, 2.2, 0]), [0, 3.0, 3], t * 0.6)};
  }
  if (f < 400) {
    const t = range(f, 330, 400);
    return {pos: [1.2 - t * 0.2, 2.1, 4.4], look: [-0.2, 2.0, 7.4]};
  }
  if (f < 445) {
    const t = range(f, 400, 445);
    return {pos: [0.6, 2.0, 3.5 + t * 0.25], look: [-0.2, 2.35, 7.2]};
  }
  if (f < 505) {
    const t = smooth(range(f, 445, 505));
    return {pos: v([1.5, 2.4, 3.3], [1.7, 2.5, 2.9], t), look: [-0.4, 2.0, 6.8]};
  }
  if (f < 565) {
    const t = smooth(range(f, 505, 565));
    return {pos: v([1.7, 2.5, 2.9], [2.2, 2.8, 1.4], t), look: add(cp, [0, 1.9, 0])};
  }
  if (f < 668) return {pos: [4.8, 3.0, c.z + 2.4], look: add(cp, [0, 1.7, 0])};
  if (f < 805) {
    const t = smooth(range(f, 668, 805));
    return {pos: v([0.1, 3.2, 3.4], [0.0, 3.0, 2.7], t), look: add(cp, [0, 1.8 - range(f, 790, 805) * 0.4, 0])};
  }
  const look: V3 = [-0.6, 2.4, -1.5];
  const endS5: V3 = [-0.2, 2.65, 0.85];
  if (f < 1000) {
    const t = easeInOut(range(f, 805, 1000));
    return {pos: v([0.25, 2.95, 2.5], endS5, t), look};
  }
  const t = range(f, 1000, 1140);
  const B: V3 = [-0.4, 2.75, 4.6];
  const C: V3 = [-3, 9.5, 24];
  const pos = t < 0.35 ? v(endS5, B, Math.pow(t / 0.35, 2)) : v(B, C, easeOut((t - 0.35) / 0.65));
  // keep the velocity continuous-ish at the joint
  return {pos, look: v(look, [0, 3.6, 0], easeInOut(t))};
};

const CameraRig: React.FC<{frame: number; flash: number}> = ({frame, flash}) => {
  const {camera} = useThree();
  const {pos, look} = camAt(frame);
  const t = frame / 30;
  const shake = 0.015 + flash * 0.04;
  camera.position.set(pos[0] + Math.sin(t * 7.1) * shake, pos[1] + Math.sin(t * 9.3 + 1) * shake, pos[2]);
  camera.lookAt(look[0], look[1], look[2]);
  const pc = camera as THREE.PerspectiveCamera;
  pc.fov = 52;
  pc.near = 0.1;
  pc.far = 900;
  pc.updateProjectionMatrix();
  return null;
};

export const Scene: React.FC<{frame: number}> = ({frame}) => {
  const {scene} = useThree();
  const flash = flashAt(frame);
  const gust = gustAt(frame);
  const fogCol = useMemo(() => new THREE.Color(), []);
  fogCol.set('#1a2034').lerp(new THREE.Color('#6d7aa8'), flash * 0.6);
  if (!scene.fog) scene.fog = new THREE.Fog('#1a2034', 22, 140);
  (scene.fog as THREE.Fog).color.copy(fogCol);
  scene.background = fogCol;

  const {pose, pos, rotY} = poseAt(frame);
  const cam = camAt(frame);
  const center = new THREE.Vector3(cam.pos[0] * 0.5 + cam.look[0] * 0.5, cam.pos[1], cam.pos[2] * 0.5 + cam.look[2] * 0.5);

  return (
    <>
      <CameraRig frame={frame} flash={flash} />
      <ambientLight intensity={0.55 + flash * 1.8} color="#7c8cc4" />
      <hemisphereLight args={['#5d6fae', '#1d2420', 0.6 + flash]} />
      <directionalLight position={[-12, 20, 14]} intensity={1.2 + flash * 4.5} color="#a9b8ff" />
      <directionalLight position={[10, 6, -10]} intensity={0.5} color="#e06fb0" />
      <Sky time={frame / 30} flash={flash} />
      <Bolt frame={frame} />
      <City />
      <Ground frame={frame} />
      <Trees frame={frame} gust={gust} />
      <Palace frame={frame} />
      <Lantern frame={frame} gust={gust} />
      <group position={pos} rotation={[0, rotY, 0]}>
        <Arkand pose={pose} />
        {/* wet shadow blob */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, pose.sit * 0.35]}>
          <circleGeometry args={[0.55 + pose.sit * 0.35, 20]} />
          <meshBasicMaterial color="#0d1018" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      </group>
      <Zzz frame={frame} pos={pos} />
      <Rain frame={frame} center={center} wind={gust} cam={cam.pos} />
      <Splashes frame={frame} center={center} />
      <Leaves frame={frame} center={center} gust={gust} cam={cam.pos} />
    </>
  );
};

// floating "Z z z" while sleeping
const zTex = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    g.font = '900 104px Inter, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 16;
    g.strokeStyle = '#16121f';
    g.strokeText('Z', 64, 68);
    g.fillStyle = '#C8F53A';
    g.fillText('Z', 64, 68);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
})();

const Zzz: React.FC<{frame: number; pos: V3}> = ({frame, pos}) => {
  if (frame < ASLEEP + 8) return null;
  return (
    <group position={[pos[0] + 0.45, pos[1] + 2.9, pos[2] + 0.3]}>
      {[0, 1, 2].map((i) => {
        const p = (((frame - ASLEEP) / 55 + i / 3) % 1 + 1) % 1;
        const s = 0.18 + p * 0.3;
        const op = Math.sin(p * Math.PI);
        return (
          <sprite key={i} position={[p * 0.7 + Math.sin(p * 6 + i) * 0.1, p * 1.3, 0]} scale={[s, s, s]}>
            <spriteMaterial map={zTex()} transparent opacity={op} depthWrite={false} fog={false} />
          </sprite>
        );
      })}
    </group>
  );
};

