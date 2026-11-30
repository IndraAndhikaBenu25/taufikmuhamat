// "TERDAMPAR, Part 1" — POV, toon-shaded 3D: stranded on an Earth-like planet between fields and rocks.
import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import "@fontsource/oswald/700.css";
import { Hand, hash, Limb, RealCtx, Toon, ToonBox } from "../bunker/toon3d";
import { Astronaut } from "./people";
import { Env, SkyDome, voTalk } from "./common";
import { Glow } from "../v2/fx";

export const LAND_LEN = 1110; // 37 s
export const S = { wake: 0, sit: 110, pan: 170, radio: 230, sky: 360, rustle: 540, pop: 600, rock: 690, eyes: 745, look: 768, fall: 800, end: 905 } as const;
// slow motion from the fall on: animations run at 22% speed
export const warp = (f: number) => (f < S.fall ? f : S.fall + (f - S.fall) * 0.22);
export const SOS_AT = 305;


const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const k = (f: number, a: number[], b: number[]) => interpolate(f, a, b, { ...clamp, easing: ease });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const POD = V(-4.2, 0, -7.5);
const BOULDER = V(4.6, 0, -7);
const BIMA = V(0.9, 0, -5.2);


// ---------- the wheat field (instanced, sways with the wind) ----------
const Field: React.FC<{ f: number }> = ({ f }) => {
  const N = 1700;
  const data = useMemo(() => {
    const pts: { x: number; z: number; h: number; c: number }[] = [];
    let i = 0;
    while (pts.length < N && i < N * 4) {
      const x = (hash(i * 3) - 0.5) * 26, z = 5 - hash(i * 3 + 1) * 22;
      i++;
      if (Math.hypot(x, z) < 1.7) continue; // our little clearing
      if (Math.hypot(x - POD.x, z - POD.z) < 2.6) continue; // the crash crater
      if (Math.hypot(x - BOULDER.x, z - BOULDER.z) < 2.2) continue;
      { // keep a low gap in the wheat between us and the rock, so we can see it from the ground
        const L = Math.hypot(BOULDER.x, BOULDER.z), u = (x * BOULDER.x + z * BOULDER.z) / (L * L);
        if (u > 0 && u < 1 && Math.hypot(x - u * BOULDER.x, z - u * BOULDER.z) < 0.9) continue;
      }
      pts.push({ x, z, h: 0.7 + hash(i * 5) * 0.6, c: hash(i * 7) });
    }
    return pts;
  }, []);
  const mesh = useMemo(() => {
    const g = new THREE.ConeGeometry(0.05, 1, 4, 1);
    g.translate(0, 0.5, 0);
    const m = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    const im = new THREE.InstancedMesh(g, m, data.length);
    const col = new THREE.Color();
    data.forEach((p, i) => im.setColorAt(i, col.set(p.c < 0.5 ? "#E8C84A" : p.c < 0.85 ? "#D9AE2E" : "#F2DC70")));
    return im;
  }, [data]);
  const heads = useMemo(() => {
    const g = new THREE.CapsuleGeometry(0.06, 0.16, 3, 6);
    const m = new THREE.MeshStandardMaterial({ color: "#F5DC6A", roughness: 0.75 });
    return new THREE.InstancedMesh(g, m, data.length);
  }, [data]);
  const o = new THREE.Object3D();
  const rustle = f >= S.rustle && f < S.pop + 10 ? 1 : 0;
  data.forEach((p, i) => {
    let sway = Math.sin(f * 0.07 + p.x * 0.35 + p.z * 0.2) * 0.12;
    const d = Math.hypot(p.x - BIMA.x, p.z - BIMA.z);
    if (rustle && d < 1.6) sway += Math.sin(f * 0.9 + i) * 0.35 * (1 - d / 1.6);
    o.position.set(p.x, 0, p.z);
    o.rotation.set(sway, 0, sway * 0.6);
    o.scale.set(1, p.h, 1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    o.position.set(p.x, 0, p.z);
    o.translateY(p.h);
    o.scale.set(1, 1, 1);
    o.updateMatrix();
    heads.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  return (
    <>
      <primitive object={mesh} />
      <primitive object={heads} />
    </>
  );
};

// ---------- props ----------
const Rock: React.FC<{ p: [number, number, number]; s: [number, number, number]; r?: number; color?: string }> = ({ p, s, r = 0, color = "#8E8C86" }) => (
  <Toon color={color} position={p} scale={s} rotation={[0, r, 0.1]} ow={0.035}>
    <dodecahedronGeometry args={[1, 0]} />
  </Toon>
);

const Pod: React.FC<{ f: number }> = ({ f }) => (
  <group position={POD}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
      <circleGeometry args={[2.4, 32]} />
      <meshStandardMaterial color="#4A3A2A" roughness={1} />
    </mesh>
    <group rotation={[0.35, 0.6, 0.5]} position={[0, 0.6, 0]}>
      <Toon color="#F2F2EE" ow={0.03}>
        <capsuleGeometry args={[0.9, 1.6, 8, 20]} />
      </Toon>
      <Toon color="#E8742C" position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} ow={0.05}>
        <torusGeometry args={[0.92, 0.12, 8, 30]} />
      </Toon>
      <Toon color="#7FC6F0" position={[0, 0.9, 0.62]} rotation={[-0.4, 0, 0]} ow={0.06}>
        <circleGeometry args={[0.35, 20]} />
      </Toon>
      {/* a torn panel */}
      <ToonBox size={[0.9, 0.06, 0.7]} position={[0.95, -0.4, 0.3]} rotation={[0.3, 0.4, 1.1]} color="#D9D6CE" />
    </group>
    {/* smoke */}
    {Array.from({ length: 12 }).map((_, i) => {
      const life = ((f + i * 11) % 130) / 130;
      return (
        <Toon key={i} color={i % 2 ? "#6E6A66" : "#85807A"} position={[0.3 + Math.sin(life * 4 + i) * 0.4 + life * 1.5, 1.2 + life * 6, 0.2]} scale={0.3 + life * 1.1} ow={0.04}>
          <sphereGeometry args={[1, 12, 10]} />
        </Toon>
      );
    })}
    {/* little flames */}
    {[0, 1, 2].map((i) => (
      <Toon key={i} color={i % 2 ? "#FFB23D" : "#FF6A2B"} position={[-0.5 + i * 0.5, 0.25, 0.9]} scale={[0.25, 0.45 + 0.15 * Math.sin(f * 0.6 + i * 2), 0.25]} ow={0.08}>
        <coneGeometry args={[1, 1.4, 8]} />
      </Toon>
    ))}
  </group>
);

const BoulderCreature: React.FC<{ f: number; real: number }> = ({ f, real }) => {
  const open = interpolate(f, [S.eyes, S.eyes + 4, S.eyes + 14, S.eyes + 17, S.eyes + 22], [0, 1, 1, 0.05, 1], clamp);
  const turn = interpolate(real, [S.look, S.look + 18], [0, -0.62], { ...clamp, easing: Easing.bezier(0.6, 0, 0.2, 1) });
  const down = interpolate(real, [S.fall + 20, S.fall + 80], [0, 1], clamp);
  const lean = interpolate(real, [S.look, S.fall + 90], [0, 0.18], clamp);
  return (
    <group position={BOULDER} rotation={[lean, turn, 0]}>
      <Toon color="#8A8780" position={[0, 1.4, 0]} scale={[2.1, 1.6, 1.7]} rotation={[0, 0.3, 0]} ow={0.03}>
        <dodecahedronGeometry args={[1, 1]} />
      </Toon>
      <Toon color="#6E9A45" position={[-0.5, 2.85, 0.3]} scale={[1.1, 0.25, 0.9]} ow={0.05}>
        <sphereGeometry args={[1, 12, 8]} />
      </Toon>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.7, 1.8, 1.72]}>
          <mesh scale={[0.42, 0.42 * open + 0.001, 0.15]}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshBasicMaterial color="#F7F3E6" />
          </mesh>
          <mesh position={[0, -0.12 * down * open, 0.1]} scale={[0.19, 0.23 * open + 0.001, 0.1]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshBasicMaterial color="#1E1B22" />
          </mesh>
          {/* the crack the eye opens from */}
          <mesh position={[0, 0, 0.12]} scale={[0.48, 0.03, 0.02]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color="#2A2826" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// the emergency radio, drawn on a canvas so its screen can change
const useRadioScreen = (f: number) => {
  const res = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 160;
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return { cv, t };
  }, []);
  const c = res.cv.getContext("2d")!;
  c.fillStyle = "#0E2A1E";
  c.fillRect(0, 0, 256, 160);
  c.fillStyle = "#6CFF9E";
  c.font = "bold 30px monospace";
  c.textAlign = "center";
  if (f < 262) {
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(108,255,158,${hash(i + f * 7) * 0.6})`; c.fillRect(hash(i * 3 + f) * 256, hash(i * 5 + f * 3) * 160, 4, 4); }
  } else if (f < SOS_AT) {
    c.fillText("MENCARI", 128, 62);
    c.fillText("SINYAL" + ".".repeat(1 + (Math.floor(f / 8) % 3)), 128, 104);
  } else {
    c.font = "bold 46px monospace";
    c.fillText("SOS", 128, 70);
    c.font = "bold 26px monospace";
    c.fillText("TERKIRIM ✓", 128, 118);
  }
  res.t.needsUpdate = true;
  return res.t;
};

const World: React.FC = () => {
  const f0 = useCurrentFrame();
  const f = warp(f0);
  const { camera } = useThree();
  const screen = useRadioScreen(f);

  // ---- camera: wake up lying down, sit up, look around, look at the radio, the sky, the field, the boulder ----
  const lying = k(f, [S.sit, S.sit + 30], [1, 0]);
  const eye = V(0, 0.32 + (1 - lying) * 0.78, 0.4 - (1 - lying) * 0.4);
  const breathe = Math.sin(f * 0.08) * 0.01;
  eye.y += breathe;
  const targets: [number, THREE.Vector3][] = [
    [0, V(0.5, 9, -2)],
    [S.sit + 10, V(0.5, 9, -2)],
    [S.sit + 30, V(POD.x, 1.4, POD.z)],
    [S.pan, V(POD.x, 1.3, POD.z)],
    [S.radio - 20, V(2.5, 1.2, -9)],
    [S.radio, V(0, 0.2, -1.3)],
    [S.sky - 10, V(0, 0.2, -1.3)],
    [S.sky + 24, V(-1, 30, -60)],
    [S.rustle - 6, V(1, 31, -60)],
    [S.rustle + 14, V(BIMA.x, 0.8, BIMA.z)],
    [S.rock - 2, V(BIMA.x, 1.2, BIMA.z)],
    [S.rock + 22, V(BOULDER.x, 1.6, BOULDER.z)],
    [S.end, V(BOULDER.x, 1.75, BOULDER.z)],
  ];
  let look = targets[0][1].clone();
  for (let i = 0; i < targets.length - 1; i++) {
    const [fa, a] = targets[i], [fb, b] = targets[i + 1];
    if (f >= fa && f <= fb) look = a.clone().lerp(b, ease((f - fa) / Math.max(1, fb - fa)));
    if (f > fb) look = b.clone();
  }
  // a slow push toward the boulder at the end
  if (f > S.rock) eye.z -= k(f, [S.rock, S.end], [0, 0.9]);
  if (f >= S.eyes && f < S.eyes + 10) eye.x += Math.sin(f * 2.5) * 0.02;
  // Arkand stumbles back and falls (slow motion): down to the ground, looking up at the rock
  const fallK = interpolate(f0, [S.fall, S.fall + 80], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0, 0.15, 1) });
  const bump = f0 > S.fall + 62 && f0 < S.fall + 80 ? Math.sin((f0 - S.fall - 62) * 0.9) * 0.04 * (1 - (f0 - S.fall - 62) / 18) : 0;
  eye.y = eye.y * (1 - fallK) + 0.42 * fallK + bump;
  eye.z += 0.6 * fallK;
  eye.x -= 0.25 * fallK;
  look.y += 1.1 * fallK;
  camera.position.copy(eye);
  camera.up.set(Math.sin(-0.2 * fallK), Math.cos(0.2 * fallK), 0);
  camera.lookAt(look);
  camera.updateMatrixWorld();

  // ---- the radio in our hands ----
  const radioIn = k(f, [S.radio - 6, S.radio + 10, S.sky - 4, S.sky + 8], [0, 1, 1, 0]);
  const rp = V(0, -0.02 - (1 - radioIn) * 0.45, -0.9);
  const press = f >= SOS_AT - 6 && f < SOS_AT ? 1 : 0;
  const talk = voTalk(f0 + 1630, "aldi");
  const tx = (v: THREE.Vector3) => v.toArray() as [number, number, number];

  return (
    <>
      <SkyDome elevation={38} azimuth={110} rayleigh={1.4} turbidity={7} />
      <fog attach="fog" args={["#E8D29A", 22, 70]} />
      <hemisphereLight args={["#DDEBFF", "#6A5A3A", 0.7]} />
      <directionalLight position={[-9, 12, 5]} intensity={4.2} color="#FFF1D8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-bias={-0.0004} />
      {/* two suns and a faint ringed planet: not Earth */}
      <mesh position={[-5, 30, -60]}><sphereGeometry args={[2.2, 24, 16]} /><meshBasicMaterial color="#FFF7DC" fog={false} toneMapped={false} /></mesh>
      <Glow position={[-5, 30, -60]} size={9} color="#FFF4D6" />
      <Glow position={[-5, 30, -60]} size={20} color="#FFD27A" opacity={0.55} />
      <mesh position={[3, 37, -62]}><sphereGeometry args={[1.4, 24, 16]} /><meshBasicMaterial color="#FFD9EA" fog={false} toneMapped={false} /></mesh>
      <Glow position={[3, 37, -62]} size={6} color="#FFE6F0" />
      <Glow position={[3, 37, -62]} size={11} color="#FF9AC6" opacity={0.5} />
      <group position={[9, 22, -66]} rotation={[0.4, 0, -0.3]}>
        <mesh>
          <sphereGeometry args={[7, 40, 30]} />
          <meshBasicMaterial color="#DCE6F4" transparent opacity={0.55} fog={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2 - 0.3, 0, 0]}>
          <ringGeometry args={[9, 13, 64]} />
          <meshBasicMaterial color="#EEF2FA" transparent opacity={0.35} side={THREE.DoubleSide} fog={false} />
        </mesh>
      </group>
      {/* clouds */}
      {Array.from({ length: 9 }).map((_, i) => (
        <Toon key={i} color="#FFFFFF" position={[-30 + i * 8 + f * 0.01, 11 + hash(i) * 4, -40 - hash(i + 3) * 15]} scale={[4 + hash(i) * 3, 1.3, 2.5]} ow={0.02}>
          <sphereGeometry args={[1, 14, 10]} />
        </Toon>
      ))}
      {/* distant mountains */}
      {Array.from({ length: 7 }).map((_, i) => (
        <Toon key={i} color={i % 2 ? "#C9A24A" : "#B5893A"} position={[-36 + i * 12, 0, -48 - hash(i) * 8]} scale={[7 + hash(i) * 4, 9 + hash(i + 1) * 7, 6]} ow={0.015}>
          <coneGeometry args={[1, 1, 7]} />
        </Toon>
      ))}
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#C9A43A" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[1.8, 24]} />
        <meshStandardMaterial color="#A8852E" roughness={1} />
      </mesh>
      <Field f={f} />
      {/* rocks scattered through the field */}
      <Rock p={[-1.6, 0.35, -2.2]} s={[0.6, 0.45, 0.5]} />
      <Rock p={[3.4, 0.5, -0.6]} s={[0.8, 0.6, 0.7]} r={0.8} />
      <Rock p={[-6.2, 0.7, -3.4]} s={[1.1, 0.9, 1]} r={0.3} color="#9A968E" />
      <Rock p={[-6.5, 1.2, -11]} s={[2, 1.6, 1.8]} r={1.2} />
      <Rock p={[7.5, 1.0, -12]} s={[1.6, 1.3, 1.5]} r={0.4} color="#9A968E" />
      <Rock p={[3.2, 0.4, -4.3]} s={[0.55, 0.45, 0.5]} r={2} />
      <Rock p={[-3.6, 0.35, 0.6]} s={[0.6, 0.4, 0.5]} />
      <Rock p={[3.6, 0.45, 1.0]} s={[0.7, 0.5, 0.6]} r={1.4} />
      {/* odd purple flowers: another hint this isn't Earth */}
      {Array.from({ length: 30 }).map((_, i) => {
        const x = (hash(i * 13) - 0.5) * 14, z = 1 - hash(i * 13 + 1) * 12;
        if (Math.hypot(x, z) < 1.8) return null;
        return (
          <Toon key={i} color={i % 3 ? "#B46CF0" : "#5FE3D0"} position={[x, 0.95 + hash(i) * 0.3, z]} scale={0.12} ow={0.12}>
            <icosahedronGeometry args={[1, 0]} />
          </Toon>
        );
      })}
      <Pod f={f} />
      <BoulderCreature f={f} real={f0} />
      {f >= S.pop ? (
        <group position={[BIMA.x, interpolate(f, [S.pop, S.pop + 10], [-2.6, -0.05], { ...clamp, easing: Easing.out(Easing.back(1.6)) }), BIMA.z]} rotation={[0, -0.2, 0]}>
          <Astronaut who="aldi" f={f} talk={talk} wave={f < S.rock ? 1 : 0} />
        </group>
      ) : null}

      {/* our hands + the radio, attached to the camera */}
      {radioIn > 0.01 ? (
        <group position={camera.position} quaternion={camera.quaternion}>
          <group position={tx(rp)} rotation={[1.15, 0, 0]}>
            <ToonBox size={[0.22, 0.05, 0.32]} color="#3A3F46" t={0.008} />
            <ToonBox size={[0.24, 0.03, 0.06]} position={[0, 0, -0.15]} color="#E8742C" t={0.006} />
            <mesh position={[0, 0.027, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.16, 0.1]} />
              <meshBasicMaterial map={screen} toneMapped={false} />
            </mesh>
            <Toon color="#D33232" position={[0, 0.03 - press * 0.012, 0.12]} ow={0.1}>
              <cylinderGeometry args={[0.025, 0.025, 0.02, 14]} />
            </Toon>
            <Toon color="#2A2E33" position={[0.08, 0.02, -0.2]} rotation={[-0.5, 0, 0]} ow={0.1}>
              <cylinderGeometry args={[0.008, 0.008, 0.22, 6]} />
            </Toon>
            {f >= SOS_AT && (f - SOS_AT) % 20 < 10 ? <Glow position={[0.08, 0.02, -0.32]} size={0.08} color="#FF4040" /> : null}
          </group>
          <Limb a={V(-0.36, -0.6, 0.15)} b={V(-0.15, rp.y - 0.04, rp.z + 0.08)} r={0.07} color="#B9BEC6" />
          <Limb a={V(0.36, -0.6, 0.15)} b={V(0.15, rp.y - 0.04, rp.z + 0.08)} r={0.07} color="#B9BEC6" />
          <Hand position={V(-0.13, rp.y, rp.z + 0.02)} rotation={[0.5, 0.4, 0.4]} s={0.6} grip={0.6} color="#2E333B" />
          <Hand position={V(0.1, rp.y + 0.01 - press * 0.01, rp.z + 0.06)} rotation={[0.5, -0.4, -0.4]} s={0.6} grip={0.4} color="#2E333B" />
        </group>
      ) : null}
    </>
  );
};

// ---------- overlays ----------
const RescueTimer: React.FC = () => {
  const f = useCurrentFrame();
  const inK = interpolate(f, [S.sit, S.sit + 12], [0, 1], { ...clamp, easing: ease }) * interpolate(f, [S.fall, S.fall + 10], [1, 0], clamp);
  const sent = f >= SOS_AT;
  const left = 48 * 3600 - 1 - Math.floor(Math.max(0, f - SOS_AT) / 30);
  const t = sent ? `${String(Math.floor(left / 3600)).padStart(2, "0")}:${String(Math.floor((left % 3600) / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}` : "--:--:--";
  const pop = sent ? interpolate(f, [SOS_AT, SOS_AT + 8], [1.25, 1], { ...clamp, easing: Easing.out(Easing.back(2)) }) : 1;
  const red = !sent || f >= S.eyes;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 250 }}>
      <div style={{ opacity: inK, scale: String((0.8 + 0.2 * inK) * pop), background: "rgba(16,16,20,0.92)", border: `5px solid ${red ? "#E64B55" : "#4FD08A"}`, borderRadius: 22, padding: "10px 40px 12px", textAlign: "center", boxShadow: "0 8px 30px rgba(0,0,0,0.45)" }}>
        <div style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, color: sent ? "#5FE39A" : "#FF4D5E", fontSize: 32, letterSpacing: 9, marginLeft: 9 }}>{sent ? "BANTUAN TIBA DALAM" : "SINYAL HILANG"}</div>
        <div style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, color: "#FFFFFF", fontSize: 96, lineHeight: 1.05, letterSpacing: 3, opacity: sent || f % 30 < 18 ? 1 : 0.35 }}>{t}</div>
      </div>
    </AbsoluteFill>
  );
};

// waking up: eyelids open (twice), the view starts blurry
const Eyelids: React.FC = () => {
  const f = useCurrentFrame();
  if (f > 80) return null;
  const open = interpolate(f, [0, 14, 22, 30, 52, 80], [0, 0.35, 0.05, 0.6, 0.55, 1], clamp);
  const h = (1 - open) * 980;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: -100, right: -100, top: 0, height: h, background: "#050404", borderBottomLeftRadius: "50%", borderBottomRightRadius: "50%" }} />
      <div style={{ position: "absolute", left: -100, right: -100, bottom: 0, height: h, background: "#050404", borderTopLeftRadius: "50%", borderTopRightRadius: "50%" }} />
    </AbsoluteFill>
  );
};

// the long, slow-motion ending: "BERSAMBUNG..." and a like / share / follow call to action
const Icon: React.FC<{ kind: "like" | "share" | "follow"; on: boolean }> = ({ kind, on }) => {
  const c = on ? "#FFFFFF" : "#17151A";
  if (kind === "like") return <svg width="64" height="64" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3.1 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.8 0 6 3.9 4.5 7.3C19.5 16.4 12 21 12 21z" fill={c} /></svg>;
  if (kind === "share") return <svg width="64" height="64" viewBox="0 0 24 24"><path d="M2 11.5 22 3l-7.5 18-3.2-7.3L2 11.5z" fill={c} /></svg>;
  return <svg width="64" height="64" viewBox="0 0 24 24"><circle cx="9" cy="8" r="4.2" fill={c} /><path d="M1.5 21c0-4.4 3.4-7.5 7.5-7.5s7.5 3.1 7.5 7.5z" fill={c} /><path d="M19 7v8M15 11h8" stroke={c} strokeWidth="2.6" strokeLinecap="round" /></svg>;
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  if (f < S.fall) return null;
  // the shock: a white flash as he falls, then a heavy slow-motion vignette
  const flash = interpolate(f, [S.fall, S.fall + 2, S.fall + 12], [0, 0.85, 0], clamp);
  const vig = interpolate(f, [S.fall, S.fall + 60], [0, 0.75], clamp);
  const t = f - S.end;
  const a = interpolate(t, [0, 30], [0, 1], { ...clamp, easing: ease });
  const beat = t > 0 ? 1 + 0.035 * Math.max(0, Math.sin(t * 0.21)) ** 8 : 1;
  const items: { kind: "like" | "share" | "follow"; label: string; at: number; color: string }[] = [
    { kind: "like", label: "LIKE", at: 60, color: "#FF3B5C" },
    { kind: "share", label: "SHARE", at: 85, color: "#3FA7E0" },
    { kind: "follow", label: "FOLLOW", at: 110, color: "#7BD66F" },
  ];
  return (
    <>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 30%, rgba(10,0,0,${vig}) 100%)` }} />
      <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: flash }} />
      {t >= 0 ? (
        <AbsoluteFill style={{ background: `rgba(6,4,4,${0.45 * a})`, alignItems: "center", paddingTop: 470 }}>
          <div style={{ opacity: a, scale: String((0.94 + 0.06 * a) * beat), textAlign: "center", fontFamily: "Oswald, sans-serif", fontWeight: 700 }}>
            <div style={{ fontSize: 150, color: "#FFD84A", WebkitTextStroke: "18px #17151A", paintOrder: "stroke fill", letterSpacing: 2 + (1 - a) * 40 }}>BERSAMBUNG...</div>
            <div style={{ fontSize: 46, color: "#FFFFFF", letterSpacing: 8, marginTop: 6 }}>TERDAMPAR · EPISODE 1</div>
          </div>
          <div style={{ display: "flex", gap: 26, marginTop: 110 }}>
            {items.map((it) => {
              const show = interpolate(t, [it.at - 20, it.at - 8], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
              const tap = interpolate(t, [it.at, it.at + 4, it.at + 10], [1, 0.82, 1], clamp);
              const on = t >= it.at + 2;
              return (
                <div key={it.kind} style={{ opacity: show, scale: String(show * tap), display: "flex", flexDirection: "column", alignItems: "center", gap: 10, background: on ? it.color : "#FFFFFF", border: "6px solid #17151A", borderRadius: 28, padding: "22px 26px 16px", boxShadow: on ? `0 0 40px ${it.color}` : "0 8px 0 #17151A" }}>
                  <Icon kind={it.kind} on={on} />
                  <div style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, fontSize: 40, letterSpacing: 4, color: on ? "#FFFFFF" : "#17151A" }}>{it.label}</div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 44, opacity: interpolate(t, [125, 145], [0, 1], clamp), fontFamily: "Oswald, sans-serif", fontWeight: 700, fontSize: 48, letterSpacing: 3, color: "#FFFFFF", textShadow: "0 3px 12px #000" }}>
            IKUTI UNTUK EPISODE 2!
          </div>
        </AbsoluteFill>
      ) : null}
    </>
  );
};

export const Act3: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const blur = interpolate(f, [0, 40, 95], [14, 8, 0], clamp);
  const fadeOut = interpolate(f, [LAND_LEN - 10, LAND_LEN], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <AbsoluteFill style={{ filter: [blur > 0.1 ? `blur(${blur}px)` : '', f >= S.fall ? `saturate(${interpolate(f, [S.fall, S.fall + 40], [1, 0.55], clamp)}) contrast(1.12)` : ''].join(' ').trim() || undefined }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true }} camera={{ fov: 62, position: [0, 1.1, 0], near: 0.03, far: 400 }}>
          <RealCtx.Provider value>
            <Env intensity={0.35} exposure={0.5} />
            <World />
          </RealCtx.Provider>
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(30,20,0,0.45) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(200deg, rgba(255,220,150,0.18) 0%, rgba(0,0,0,0) 45%)", mixBlendMode: "screen" }} />
      <Eyelids />
      <RescueTimer />
      <EndCard />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
