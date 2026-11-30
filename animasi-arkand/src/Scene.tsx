import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Arkand, Pose} from './Arkand';
import {Palace} from './Palace';
import {Bolt, City, Ground, Lantern, Leaves, Rain, Sky, Splashes, Trees} from './World';
import {Mist, RainSheets, RoofDrips, Stranger, StrikeFX, WindowEyes} from './FX';
import {T} from './toon';
import {
  LIGHTNING, CLOSE_STRIKE, LOCK_BREAK, PUSH1, PUSH2, SHIELD, STUMBLE, LOOK_UP, LOOK_LOCK, SLUMP, RECOIL,
  LOOK_TOWER, TURN, WIPE, SIT, YAWN, EYES_SHUT, PEEK, LOOK_PALACE, LOOK_BACK, DESPAIR, LOOK_WINDOW, STEPS, LOOK_LANTERN, EYES_OPEN,
  bump, charAt, clamp, SLOWMO_START, gustAt, easeInOut, flashAt, lerp, range, smooth,
} from './timeline';

type V3 = [number, number, number];

// facing angle of the body (model faces +z)
const facingAt = (f: number) => {
  if (f >= TURN[0]) return lerp(Math.PI, 0.05, easeInOut(range(f, TURN[0], TURN[1])));
  for (let k = Math.floor(f); k >= 0; k--) {
    const a = charAt(k);
    const b = charAt(k + 1);
    if (Math.hypot(b.x - a.x, b.z - a.z) > 0.004) return Math.atan2(b.x - a.x, b.z - a.z);
  }
  return Math.PI;
};

// ---------------- body pose (only legs/torso are seen in POV) ----------------
const bodyAt = (f: number): {pose: Pose; pos: V3; rotY: number} => {
  const c = charAt(f);
  const time = f / 30;
  let walkAmt = c.walkAmt;
  let phase = c.phase;
  if (f >= TURN[0] && f <= TURN[1] + 4) {
    walkAmt = 0.45 * Math.sin(range(f, TURN[0], TURN[1] + 4) * Math.PI);
    phase = (f - TURN[0]) * 0.32;
  }
  const s = smooth(range(f, SIT[0], SIT[1]));
  const slump = bump(f, SLUMP[0], SLUMP[1], 10);
  const stumble = bump(f, STUMBLE[0] + 4, STUMBLE[1] - 8, 6);
  const pose: Pose = {
    phase, walkAmt,
    hunch: lerp(0.24 + slump * 0.35 + stumble * 0.4, -0.14, s),
    armL: [0, 0], armR: [0, 0],
    headX: 0, headZ: 0, eyeOpen: 1, mouth: 0,
    sit: s, shake: 0, time, gust: gustAt(f),
  };
  return {pose, pos: [c.x, c.y, c.z - s * 0.42], rotY: facingAt(f)};
};

// ---------------- POV camera ----------------
export type Pov = {pos: THREE.Vector3; yaw: number; pitch: number; roll: number; fov: number};

// yaw/pitch that make the camera look at a world point (camera looks down -z at yaw 0)
const aim = (from: THREE.Vector3, to: V3, ref = 0) => {
  const dx = to[0] - from.x;
  const dy = to[1] - from.y;
  const dz = to[2] - from.z;
  let yaw = Math.atan2(-dx, -dz);
  while (yaw - ref > Math.PI) yaw -= 2 * Math.PI;
  while (yaw - ref < -Math.PI) yaw += 2 * Math.PI;
  const pitch = Math.atan2(dy, Math.hypot(dx, dz));
  return {yaw, pitch};
};

const shakeN = (f: number, k: number) => Math.sin(f * 1.7 + k) * 0.6 + Math.sin(f * 3.1 + k * 2) * 0.4;

export const povAt = (f: number): Pov => {
  const {pose, pos, rotY} = bodyAt(f);
  const c = charAt(f);
  const h = pose.hunch;
  const hipY = 0.85 - pose.sit * 0.68;
  // eye in model space (torso pivots at hips)
  const ey = 1.48 * Math.cos(h) - 0.05 * Math.cos(h) - 0.42 * Math.sin(h);
  const ez = 1.48 * Math.sin(h) - 0.05 * Math.sin(h) + 0.42 * Math.cos(h);
  const p = new THREE.Vector3(pos[0] + Math.sin(rotY) * ez, pos[1] + hipY + ey, pos[2] + Math.cos(rotY) * ez);

  const gust = gustAt(f);
  const t = f / 30;
  const walk = pose.walkAmt * (1 - pose.sit);
  // head bob + breathing
  p.y += Math.sin(c.phase * 2) * 0.045 * walk;
  p.x += Math.sin(c.phase) * 0.03 * walk;
  // wind shove
  p.x += gust * 0.05 * Math.sin(t * 1.3);

  let yaw = rotY - Math.PI;
  let pitch = -0.04 + Math.sin(t * 2.3) * 0.012;
  let roll = Math.sin(c.phase) * 0.018 * walk - gust * 0.03 * Math.sin(t * 0.9 + 1);
  let fov = 58;

  // waking up on the road: from looking at the mud up to the palace (revealed by lightning)
  if (f < LOOK_PALACE[1] + 10) pitch = lerp(-0.55, 0.14, easeInOut(range(f, EYES_OPEN + 20, LOOK_PALACE[1])));
  // look back at the city that shut him out
  const lb = bump(f, LOOK_BACK[0], LOOK_BACK[1], 28);
  yaw += 2.75 * lb;
  pitch -= 0.06 * lb;
  // wind gust makes the head turn away
  yaw += -0.12 * bump(f, STUMBLE[0] - 32, STUMBLE[0] - 10, 10);
  roll += 0.12 * bump(f, STUMBLE[0] - 32, STUMBLE[0] - 8, 8);
  // stumble
  const st = bump(f, STUMBLE[0], STUMBLE[1] - 10, 5);
  pitch -= 0.75 * st;
  roll += 0.22 * st;
  // gate: look up at the spikes, down at the padlock
  pitch += 0.72 * bump(f, LOOK_UP[0], LOOK_UP[1], 10);
  yaw += 0.08 * bump(f, LOOK_UP[0], LOOK_UP[1], 10);
  pitch -= 0.42 * bump(f, LOOK_LOCK[0], LOOK_LOCK[1], 7);
  pitch -= 0.08 * (bump(f, PUSH1[0], PUSH1[1], 6) + bump(f, PUSH2[0], PUSH2[1], 6));
  pitch -= 0.75 * bump(f, SLUMP[0], SLUMP[1], 10);
  // despair, looking at the sky -> the bolt strikes the keep
  pitch += 0.62 * bump(f, DESPAIR[0], DESPAIR[1], 8) * (1 - range(f, DESPAIR[1], DESPAIR[1] + 34));
  // recoil after the strike
  const rc = bump(f, RECOIL[0], RECOIL[1], 4);
  p.z += 0.55 * smooth(range(f, RECOIL[0], RECOIL[0] + 8)) * (1 - smooth(range(f, RECOIL[1], RECOIL[1] + 14)));
  roll += 0.08 * rc;
  // look around the courtyard
  yaw += -0.75 * bump(f, LOOK_TOWER[0], LOOK_TOWER[1], 12);
  pitch += 0.32 * bump(f, LOOK_TOWER[0], LOOK_TOWER[1], 12);
  // the dark window where something stares back
  const lw = bump(f, LOOK_WINDOW[0], LOOK_WINDOW[1], 14);
  {
    const a = aim(p, [0, 11.9, -3.42], yaw);
    yaw = lerp(yaw, a.yaw, lw);
    pitch = lerp(pitch, a.pitch, lw);
  }
  fov -= 14 * bump(f, LOOK_WINDOW[0] + 15, LOOK_WINDOW[1] - 5, 10); // slow push-in
  pitch -= 0.3 * bump(f, STEPS[0], STEPS[1], 8); // watch the steps
  // under the roof: turn back to watch the storm
  // wipe face
  pitch -= 0.05 * bump(f, WIPE[0], WIPE[1], 5);
  // sit down
  pitch -= 0.12 * bump(f, SIT[0] + 10, SIT[1] + 30, 10);
  // look up at the lantern nobody should have lit
  const ll = bump(f, LOOK_LANTERN[0], LOOK_LANTERN[1], 16);
  {
    const a = aim(p, [-1.9 + Math.sin(t * 2.6) * 0.1, 3.7, 1.45], yaw);
    yaw = lerp(yaw, a.yaw, ll);
    pitch = lerp(pitch, a.pitch, ll);
  }
  // yawn
  pitch += 0.3 * bump(f, YAWN[0], YAWN[1], 10);
  // nodding off
  if (f > YAWN[1] + 5) {
    const k = range(f, YAWN[1] + 5, EYES_SHUT);
    pitch -= 0.35 * k + 0.12 * Math.max(0, Math.sin(k * 14));
    roll += 0.38 * smooth(k);
    p.y -= 0.12 * smooth(k);
  }
  // the peek
  if (f >= PEEK[0] - 4) {
    pitch = -0.08 - 0.03;
    roll = 0.34;
    yaw = rotY - Math.PI + 0.02;
    fov = lerp(58, 36, smooth(range(f, PEEK[0], PEEK[0] + 25))) - 10 * smooth(range(f, SLOWMO_START, PEEK[1]));
  }

  // camera shake: thunder, rattling, recoil
  const flash = flashAt(f);
  let sh = flash * 0.012 + (bump(f, PUSH1[0], PUSH1[1], 4) + bump(f, PUSH2[0], PUSH2[1], 4) * 1.5) * 0.02;
  const ld = f - LIGHTNING[CLOSE_STRIKE];
  if (ld >= 0 && ld < 40) sh += 0.06 * Math.exp(-ld / 10);
  pitch += shakeN(f, 1) * sh;
  yaw += shakeN(f, 4) * sh;
  roll += shakeN(f, 7) * sh * 0.6;
  return {pos: p, yaw, pitch, roll, fov};
};

const CameraRig: React.FC<{pov: Pov}> = ({pov}) => {
  const {camera} = useThree();
  camera.position.copy(pov.pos);
  camera.rotation.set(pov.pitch, pov.yaw, pov.roll, 'YXZ');
  const pc = camera as THREE.PerspectiveCamera;
  pc.fov = pov.fov;
  pc.near = 0.04;
  pc.far = 900;
  pc.updateProjectionMatrix();
  pc.updateMatrixWorld();
  return null;
};

// ---------------- first-person arms (attached to the camera) ----------------
const SKIN = '#ebe8e1';
const SHIRT = '#4f9d4a';
const up = new THREE.Vector3(0, 1, 0);

const Limb: React.FC<{s: THREE.Vector3; h: THREE.Vector3; left?: boolean}> = ({s, h, left}) => {
  const dir = h.clone().sub(s);
  const len = dir.length();
  dir.normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
  const e = new THREE.Euler().setFromQuaternion(q);
  const mid = s.clone().add(h).multiplyScalar(0.5);
  const sleeveEnd = s.clone().addScaledVector(dir, len * 0.42);
  const sMid = s.clone().add(sleeveEnd).multiplyScalar(0.5);
  return (
    <group>
      <T kind="capsule" args={[0.032, Math.max(0.01, len - 0.06)]} color={SKIN} ol={0.006} position={[mid.x, mid.y, mid.z]} rotation={[e.x, e.y, e.z]} />
      <T kind="capsule" args={[0.045, Math.max(0.01, len * 0.42)]} color={SHIRT} ol={0.006} position={[sMid.x, sMid.y, sMid.z]} rotation={[e.x, e.y, e.z]} />
      <T kind="sphere" args={[0.05, 16, 12]} color={SKIN} ol={0.007} position={[h.x, h.y, h.z]} />
      <T kind="sphere" args={[0.02, 10, 8]} color={SKIN} ol={0.005} position={[h.x + (left ? 0.04 : -0.04), h.y + 0.02, h.z + 0.01]} />
    </group>
  );
};

type HP = [number, number, number];
const mixP = (a: HP, b: HP, t: number): HP => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const handsAt = (f: number): {r: HP; l: HP} => {
  const c = charAt(f);
  const sw = Math.sin(c.phase) * c.walkAmt;
  let r: HP = [0.3, -0.78 + sw * 0.04, -0.28 - sw * 0.08];
  let l: HP = [-0.3, -0.78 - sw * 0.04, -0.28 + sw * 0.08];
  const g = gustAt(f);
  // shield the face from the wind
  const sh = bump(f, SHIELD[0], SHIELD[1], 14) * (1 - bump(f, STUMBLE[0], STUMBLE[1], 4));
  r = mixP(r, [0.1 + Math.sin(f * 0.3) * 0.01 * g, -0.15 + Math.sin(f * 0.21) * 0.015, -0.42], sh);
  // stumble: both hands out
  const stb = bump(f, STUMBLE[0] + 2, STUMBLE[1] - 6, 5);
  r = mixP(r, [0.2, -0.42, -0.55], stb);
  l = mixP(l, [-0.22, -0.44, -0.55], stb);
  // grab bars and shake
  const pu = Math.max(bump(f, PUSH1[0], PUSH1[1], 8), bump(f, PUSH2[0], PUSH2[1], 8));
  const j = Math.sin(f * 2.3) * 0.03 * pu;
  r = mixP(r, [0.17 + j, -0.1 + j * 0.5, -0.78], pu);
  l = mixP(l, [-0.19 - j, -0.12 - j * 0.5, -0.78], pu);
  // slump: hands on knees
  const sl = bump(f, SLUMP[0], SLUMP[1], 10);
  r = mixP(r, [0.24, -0.5, -0.55], sl);
  l = mixP(l, [-0.24, -0.5, -0.55], sl);
  // recoil: palms up
  const rc = bump(f, RECOIL[0], RECOIL[1], 4);
  r = mixP(r, [0.2, -0.02, -0.45], rc);
  l = mixP(l, [-0.22, 0.0, -0.45], rc);
  // wipe the rain off the face
  const w = range(f, WIPE[0], WIPE[1]);
  const wi = bump(f, WIPE[0], WIPE[1], 6);
  r = mixP(r, [lerp(0.3, -0.25, w), 0.03 - w * 0.15, -0.5], wi);
  l = mixP(l, [lerp(-0.4, 0.2, clamp(w * 1.2 - 0.2)), -0.1 - w * 0.12, -0.52], wi);
  // seated: hands on thighs
  const s = smooth(range(f, SIT[0] + 10, SIT[1]));
  r = mixP(r, [0.22, -0.62, -0.62], s);
  l = mixP(l, [-0.22, -0.62, -0.62], s);
  // yawn: hand over the mouth
  const y = bump(f, YAWN[0], YAWN[1], 10);
  r = mixP(r, [0.03, -0.26, -0.34], y);
  return {r, l};
};

const FPArms: React.FC<{frame: number; pov: Pov}> = ({frame, pov}) => {
  if (frame >= EYES_SHUT) return null;
  const {r, l} = handsAt(frame);
  const sR = new THREE.Vector3(0.3, -0.55, 0.12);
  const sL = new THREE.Vector3(-0.3, -0.55, 0.12);
  return (
    <group position={pov.pos} rotation={new THREE.Euler(pov.pitch, pov.yaw, pov.roll, 'YXZ')}>
      <Limb s={sR} h={new THREE.Vector3(...r)} />
      <Limb s={sL} h={new THREE.Vector3(...l)} left />
    </group>
  );
};

// ---------------- scene ----------------
export const Scene: React.FC<{frame: number}> = ({frame}) => {
  const {scene} = useThree();
  const flash = flashAt(frame);
  const gust = gustAt(frame);
  const fogCol = useMemo(() => new THREE.Color(), []);
  fogCol.set('#1a2034').lerp(new THREE.Color('#7884b4'), flash * 0.6);
  if (!scene.fog) scene.fog = new THREE.Fog('#1a2034', 20, 130);
  (scene.fog as THREE.Fog).color.copy(fogCol);
  scene.background = fogCol;

  const {pose, pos, rotY} = bodyAt(frame);
  const pov = povAt(frame);
  const fwd = new THREE.Vector3(-Math.sin(pov.yaw), 0, -Math.cos(pov.yaw));
  const center = pov.pos.clone().addScaledVector(fwd, 5);
  const camArr: V3 = [pov.pos.x, pov.pos.y, pov.pos.z];
  const strike = frame >= LOCK_BREAK - 2 && frame < LOCK_BREAK + 60;

  return (
    <>
      <CameraRig pov={pov} />
      <ambientLight intensity={0.5 + flash * 1.8} color="#7c8cc4" />
      <hemisphereLight args={['#5d6fae', '#1d2420', 0.55 + flash]} />
      <directionalLight position={[-12, 20, 14]} intensity={1.1 + flash * 4.5} color="#a9b8ff" />
      <directionalLight position={[10, 6, -10]} intensity={0.5} color="#e06fb0" />
      <Sky time={frame / 30} flash={flash} />
      <Bolt frame={frame} />
      {strike ? <StrikeFX frame={frame} /> : null}
      <City />
      <Ground frame={frame} />
      <Mist frame={frame} />
      <Trees frame={frame} gust={gust} />
      <Palace frame={frame} />
      <Lantern frame={frame} gust={gust} />
      <RoofDrips frame={frame} />
      <Stranger frame={frame} />
      <WindowEyes frame={frame} />
      <group position={pos} rotation={[0, rotY, 0]}>
        <Arkand pose={pose} pov />
      </group>
      <FPArms frame={frame} pov={pov} />
      <Rain frame={frame} center={center} wind={gust} cam={camArr} />
      <RainSheets frame={frame} cam={pov.pos} yaw={pov.yaw} gust={gust} />
      <Splashes frame={frame} center={center} />
      <Leaves frame={frame} center={center} gust={gust} cam={camArr} />
    </>
  );
};
