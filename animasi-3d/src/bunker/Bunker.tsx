// "BERTAHAN 24 JAM: Puting Beliung, Part 1" — first-person survival in toon-shaded 3D.
import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import "@fontsource/oswald/700.css";
import { brickTex, canvasTex, concreteTex, grassTex, Hand, hash, Limb, Toon, ToonBox, woodTex } from "./toon3d";

export const BUNKER_DURATION = 600; // 20 s
export const B = { run: 0, hatch: 150, look: 265, dark: 335, slam: 340, inside: 347, close: 430, shelf: 505, end: 560 } as const;
export const EVB = { grab: 188, pullFrom: 200, pullTo: 250, plank: 300, lamp: 352 } as const;

type Cap = { from: number; to: number; text: string; hi: string; who?: "bima" };
export const BCAPS: Cap[] = [
  { from: 8, to: 74, text: "Puting beliung datang!", hi: "PUTING BELIUNG" },
  { from: 76, to: 148, text: "Cepat, ke bunker!", hi: "BUNKER!" },
  { from: 152, to: 214, text: "Pegang gagangnya!", hi: "GAGANGNYA!" },
  { from: 216, to: 262, text: "Tarik!!", hi: "TARIK!!" },
  { from: 298, to: 334, text: "Apa itu tadi?!", hi: "" },
  { from: 362, to: 428, text: "Kita aman... untuk sekarang.", hi: "AMAN...", who: "bima" },
  { from: 434, to: 502, text: "Tapi ada satu masalah...", hi: "MASALAH...", who: "bima" },
  { from: 508, to: 560, text: "Air kita cuma satu botol.", hi: "SATU BOTOL.", who: "bima" },
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const k = (f: number, a: number[], b: number[]) => interpolate(f, a, b, { ...clamp, easing: ease });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerpV = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);

// ---------- the storm outside ----------
const tornadoPos = (f: number) => V(interpolate(f, [0, 335], [-15, -8]), 0, interpolate(f, [0, 335], [-42, -20]));

const Tornado: React.FC<{ f: number }> = ({ f }) => {
  const p = tornadoPos(f);
  const rings = 18;
  return (
    <group position={p}>
      {Array.from({ length: rings }).map((_, i) => {
        const u = i / (rings - 1);
        const y = u * 26;
        const r = 0.8 + Math.pow(u, 1.6) * 8;
        const wob = Math.sin(f * 0.08 + u * 4) * (0.6 + u * 2.2);
        return (
          <group key={i} position={[wob, y, Math.cos(f * 0.07 + u * 3) * u * 1.5]} rotation={[Math.PI / 2, 0, f * 0.15 + i]}>
            <Toon color={i % 2 ? "#4D544E" : "#5C635C"} ow={0.03}>
              <torusGeometry args={[r, 0.45 + u * 1.4, 8, 40]} />
            </Toon>
          </group>
        );
      })}
      {/* dust at the base */}
      {Array.from({ length: 10 }).map((_, i) => {
        const a = f * 0.12 + i * 0.63;
        return (
          <Toon key={i} color="#7A6A52" position={[Math.cos(a) * 2.6, 0.6 + hash(i) * 1.2, Math.sin(a) * 2.6]} scale={1 + hash(i + 3)} ow={0.06}>
            <sphereGeometry args={[0.9, 12, 10]} />
          </Toon>
        );
      })}
      {/* debris orbiting the funnel */}
      {Array.from({ length: 26 }).map((_, i) => {
        const a = f * (0.09 + hash(i) * 0.05) + i;
        const y = 2 + hash(i + 1) * 20;
        const r = 2 + y * 0.32 + hash(i + 2) * 2;
        return (
          <ToonBox key={i} size={[0.25 + hash(i + 4) * 1.4, 0.08, 0.3]} position={[Math.cos(a) * r, y, Math.sin(a) * r]} rotation={[a * 2, a, a * 1.5]} color={["#8A5A33", "#D9D2C2", "#B03A30", "#6E7A86"][i % 4]} t={0.02} />
        );
      })}
    </group>
  );
};

const skyTex = () =>
  canvasTex("stormsky", 16, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#2C332F");
    g.addColorStop(0.45, "#48534A");
    g.addColorStop(0.62, "#7F8C7A");
    g.addColorStop(1, "#5D6A55");
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 512);
  });

const Hatch: React.FC<{ open: number }> = ({ open }) => {
  const conc = concreteTex();
  return (
    <group>
      <ToonBox size={[2.8, 0.55, 2.3]} position={[0, 0.27, 0]} color="#A3A59F" map={conc} />
      <group position={[0, 0.58, 0.88]} rotation={[open * 1.5, 0, 0]}>
        <group position={[0, 0.04, -0.88]}>
          <ToonBox size={[2.2, 0.08, 1.8]} color="#8C9296" map={conc} />
          {/* raised ribs like a storm door */}
          {[-0.75, 0, 0.75].map((x) => (
            <ToonBox key={x} size={[0.12, 0.06, 1.8]} position={[x, 0.07, 0]} color="#70777C" t={0.02} />
          ))}
          <ToonBox size={[2.2, 0.06, 0.12]} position={[0, 0.07, 0.3]} color="#70777C" t={0.02} />
          {/* red handle */}
          {[-0.55, 0.55].map((x) => (
            <ToonBox key={x} size={[0.07, 0.16, 0.07]} position={[x, 0.12, -0.72]} color="#B02A2A" t={0.015} />
          ))}
          <Toon color="#D33232" position={[0, 0.2, -0.72]} rotation={[0, 0, Math.PI / 2]} ow={0.12}>
            <cylinderGeometry args={[0.055, 0.055, 1.2, 16]} />
          </Toon>
        </group>
      </group>
      {/* the dark opening below */}
      {open > 0.05 ? (
        <mesh position={[0, 0.56, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.1, 1.7]} />
          <meshBasicMaterial color="#0C0B0D" />
        </mesh>
      ) : null}
    </group>
  );
};

// handle position in world space for a given door opening
const handleWorld = (open: number) => {
  const a = open * 1.5;
  const local = V(0, 0.24, -0.88 - 0.72);
  local.applyAxisAngle(V(1, 0, 0), a);
  return local.add(V(0, 0.58, 0.88));
};

const Outside: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const grass = grassTex();
  const wood = woodTex();
  const tp = tornadoPos(f);
  const open = interpolate(f, [EVB.pullFrom, EVB.pullTo], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0, 0.3, 1) });

  // ---- camera ----
  let pos: THREE.Vector3, look: THREE.Vector3;
  if (f < B.hatch) {
    const run = f / B.hatch;
    const bob = Math.abs(Math.sin(f * 0.42)) * 0.09;
    pos = V(0.8 * (1 - run) + Math.sin(f * 0.21) * 0.06, 1.62 + bob, interpolate(f, [0, B.hatch], [16, 3.4], clamp));
    const t1 = k(f, [0, 30, 70, 110], [0, 1, 1, 0]);
    look = lerpV(V(0, 0.7, -2), V(tp.x, 7, tp.z), t1 * 0.85);
  } else if (f < B.look) {
    pos = V(0, k(f, [B.hatch, B.hatch + 20], [1.6, 1.5]) + open * 0.15, k(f, [B.hatch, B.hatch + 20], [3.2, 2.45]) + open * 0.75);
    look = V(0, 0.5 + open * 1.7, 0.2 - open * 0.5);
  } else {
    pos = V(0, 1.6, 2.6);
    const t = k(f, [B.look, B.look + 26], [0, 1]);
    look = lerpV(V(0, 1.0, 0.2), V(tp.x, 8, tp.z), t);
  }
  const shake = (f >= EVB.pullFrom && f < EVB.pullTo ? 0.012 : 0.006) + (f > B.look ? 0.01 : 0);
  pos.x += Math.sin(f * 1.9) * shake;
  pos.y += Math.cos(f * 2.3) * shake;
  camera.position.copy(pos);
  camera.lookAt(look);
  camera.updateMatrixWorld();

  // ---- first-person arms ----
  let hl: THREE.Vector3, hr: THREE.Vector3, grip = 0;
  const pump = Math.sin(f * 0.42) * 0.07;
  if (f < B.hatch) {
    hl = V(-0.3, -0.27 + pump, -0.55);
    hr = V(0.3, -0.27 - pump, -0.55);
  } else if (f < B.look) {
    const hw = handleWorld(open);
    const gl = camera.worldToLocal(hw.clone().add(V(-0.3, 0, 0)));
    const gr = camera.worldToLocal(hw.clone().add(V(0.3, 0, 0)));
    const reach = k(f, [B.hatch + 6, EVB.grab], [0, 1]);
    hl = lerpV(V(-0.32, -0.32, -0.5), gl, reach);
    hr = lerpV(V(0.32, -0.32, -0.5), gr, reach);
    grip = k(f, [EVB.grab - 4, EVB.grab + 6], [0, 1]);
  } else {
    hl = V(-0.34, -0.36, -0.5);
    hr = V(0.34, -0.36, -0.5);
  }
  const shL = V(-0.36, -0.55, 0.2), shR = V(0.36, -0.55, 0.2);
  const cuff = (sh: THREE.Vector3, hand: THREE.Vector3) => lerpV(sh, hand, 0.86);

  return (
    <>
      <primitive attach="background" object={skyTex()} />
      <fog attach="fog" args={["#5E6A5A", 18, 75]} />
      <hemisphereLight args={["#B9C8B0", "#3A4532", 1.2]} />
      <directionalLight position={[-6, 10, 4]} intensity={1.6} color="#DDE8D0" />
      {/* storm clouds */}
      {Array.from({ length: 14 }).map((_, i) => (
        <Toon key={i} color={i % 2 ? "#3A413C" : "#454D46"} position={[-40 + i * 6 + Math.sin(f * 0.01 + i) * 2, 22 + hash(i) * 6, -45 + hash(i + 2) * 20]} scale={[6 + hash(i) * 4, 2.2, 5]} ow={0.02}>
          <sphereGeometry args={[1, 16, 12]} />
        </Toon>
      ))}
      <Tornado f={f} />
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshToonMaterial map={grass} color="#9CC070" />
      </mesh>
      {/* dirt path to the hatch */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 8]}>
        <planeGeometry args={[2.4, 16]} />
        <meshToonMaterial color="#8E7A5A" />
      </mesh>
      <Hatch open={open} />
      {/* farm house + barn + trees + fence */}
      <group position={[7, 0, -8]} rotation={[0, -0.4, 0]}>
        <ToonBox size={[6, 3.2, 4.5]} position={[0, 1.6, 0]} color="#E8E2D2" />
        <ToonBox size={[6.6, 0.25, 3]} position={[0, 3.75, 1.1]} rotation={[0.55, 0, 0]} color="#B03A30" />
        <ToonBox size={[6.6, 0.25, 3]} position={[0, 3.75, -1.1]} rotation={[-0.55, 0, 0]} color="#B03A30" />
        <ToonBox size={[1, 1.9, 0.1]} position={[-1.2, 0.95, 2.27]} color="#7A4A2C" map={wood} />
        <ToonBox size={[1.1, 0.9, 0.1]} position={[1.4, 1.8, 2.27]} color="#BFE0F0" />
      </group>
      <group position={[-7, 0, -5]} rotation={[0, 0.5, 0]}>
        <ToonBox size={[5, 3.6, 5]} position={[0, 1.8, 0]} color="#9A3B2E" map={wood} />
        <ToonBox size={[5.4, 0.25, 3.3]} position={[0, 4.3, 1.2]} rotation={[0.6, 0, 0]} color="#5A5F63" />
        <ToonBox size={[5.4, 0.25, 3.3]} position={[0, 4.3, -1.2]} rotation={[-0.6, 0, 0]} color="#5A5F63" />
      </group>
      {[[-3.5, -12], [3, -14], [12, -3], [-12, 4], [10, 6], [-6, 9]].map(([x, z], i) => {
        const sway = Math.sin(f * 0.25 + i) * 0.12;
        return (
          <group key={i} position={[x, 0, z]} rotation={[0, 0, sway]}>
            <Toon color="#6B4A2E" position={[0, 1, 0]} ow={0.08}>
              <cylinderGeometry args={[0.18, 0.25, 2, 10]} />
            </Toon>
            <Toon color="#5E8E3C" position={[0, 2.8, 0]} ow={0.03}>
              <sphereGeometry args={[1.5, 16, 12]} />
            </Toon>
            <Toon color="#6FA048" position={[0.5, 3.4, 0.4]} ow={0.03}>
              <sphereGeometry args={[0.9, 14, 10]} />
            </Toon>
          </group>
        );
      })}
      {Array.from({ length: 14 }).map((_, i) => (
        <ToonBox key={i} size={[0.12, 1, 0.12]} position={[-9 + i * 1.3, 0.5, -2.5]} color="#C9B38A" t={0.015} />
      ))}
      <ToonBox size={[18, 0.1, 0.06]} position={[-0.5, 0.75, -2.5]} color="#C9B38A" t={0.015} />
      {/* random flying planks across the sky */}
      {Array.from({ length: 8 }).map((_, i) => {
        const life = ((f * 0.01 + hash(i * 3)) % 1);
        return (
          <ToonBox key={i} size={[1.2, 0.08, 0.25]} position={[-25 + life * 50, 6 + hash(i) * 10, -15 - hash(i + 1) * 15]} rotation={[life * 9, life * 6, life * 4]} color={i % 2 ? "#D9D2C2" : "#8A5A33"} t={0.02} />
        );
      })}
      {/* the plank that flies right past us */}
      {f >= EVB.plank - 12 && f < EVB.plank + 12 ? (
        <ToonBox size={[2.2, 0.1, 0.35]} position={[interpolate(f, [EVB.plank - 12, EVB.plank + 12], [-7, 6]), 2.0, 1.2]} rotation={[f * 0.4, 0.3, f * 0.3]} color="#E5DDCB" t={0.025} />
      ) : null}

      {/* our own arms (attached to the camera) */}
      <group position={camera.position} quaternion={camera.quaternion}>
        <Limb a={shL} b={cuff(shL, hl)} r={0.085} color="#3D5A78" rings={0} />
        <Limb a={shR} b={cuff(shR, hr)} r={0.085} color="#3D5A78" rings={0} />
        <Toon color="#34506B" position={cuff(shL, hl).toArray() as [number, number, number]} ow={0.08}>
          <sphereGeometry args={[0.092, 14, 10]} />
        </Toon>
        <Toon color="#34506B" position={cuff(shR, hr).toArray() as [number, number, number]} ow={0.08}>
          <sphereGeometry args={[0.092, 14, 10]} />
        </Toon>
        <Hand position={hl} rotation={[-0.6, 0, -0.3]} grip={grip} s={0.9} />
        <Hand position={hr} rotation={[-0.6, 0, 0.3]} grip={grip} s={0.9} />
      </group>
    </>
  );
};

// ---------- inside the bunker ----------
const Bima: React.FC<{ f: number; talk: number; point: number }> = ({ f, talk, point }) => {
  const breathe = 1 + Math.sin(f * 0.1) * 0.012;
  const blink = (f + 20) % 90 < 4;
  const headTurn = interpolate(point, [0, 1], [0, 0.45]);
  const jacket = "#E0A43A", jacketD = "#C98A28", beanie = "#3F8F5A";
  const handR = lerpV(V(0.26, 0.82, 0.5), V(0.95, 1.55, 0.35), point);
  return (
    <group position={[0, 0, -1.3]}>
      {/* crate */}
      <ToonBox size={[1.0, 0.48, 0.8]} position={[0, 0.24, 0]} color="#A57A4A" map={woodTex()} />
      {/* legs */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Limb a={V(s * 0.2, 0.6, 0)} b={V(s * 0.23, 0.6, 0.55)} r={0.13} color="#34485E" />
          <Limb a={V(s * 0.23, 0.6, 0.55)} b={V(s * 0.24, 0.1, 0.6)} r={0.12} color="#34485E" />
          <Toon color="#3A2E28" position={[s * 0.24, 0.06, 0.68]} scale={[1, 0.6, 1.4]} ow={0.08}>
            <sphereGeometry args={[0.14, 14, 10]} />
          </Toon>
        </group>
      ))}
      {/* puffer jacket */}
      <group scale={[breathe, breathe, breathe]}>
        <Toon color={jacket} position={[0, 1.05, 0]} scale={[1, 1, 0.82]} ow={0.04}>
          <capsuleGeometry args={[0.44, 0.55, 8, 20]} />
        </Toon>
        {[0.78, 1.02, 1.26].map((y) => (
          <Toon key={y} color={jacketD} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.82, 1]} ow={0.08}>
            <torusGeometry args={[0.45, 0.04, 8, 32]} />
          </Toon>
        ))}
        <ToonBox size={[0.04, 0.8, 0.04]} position={[0.06, 1.05, 0.37]} color="#8A6020" t={0.01} />
        <Toon color={jacket} position={[0, 1.55, 0]} rotation={[Math.PI / 2, 0, 0]} ow={0.06}>
          <torusGeometry args={[0.24, 0.1, 10, 24]} />
        </Toon>
      </group>
      {/* arms */}
      <Limb a={V(-0.46, 1.38, 0)} b={V(-0.42, 0.98, 0.25)} r={0.15} color={jacket} rings={2} ringColor={jacketD} />
      <Limb a={V(-0.42, 0.98, 0.25)} b={V(-0.26, 0.82, 0.5)} r={0.13} color={jacket} />
      <Hand position={V(-0.26, 0.82, 0.55)} rotation={[-1.2, 0, 0.3]} s={1.3} color="#F0D2B8" />
      <Limb a={V(0.46, 1.38, 0)} b={lerpV(V(0.42, 0.98, 0.25), V(0.75, 1.45, 0.2), point)} r={0.15} color={jacket} rings={2} ringColor={jacketD} />
      <Limb a={lerpV(V(0.42, 0.98, 0.25), V(0.75, 1.45, 0.2), point)} b={handR} r={0.13} color={jacket} />
      <Hand position={handR} rotation={[-1.2 + point * 0.6, point * -0.6, -0.3 - point * 1.2]} s={1.3} color="#F0D2B8" grip={point * 0.6} />
      {/* head */}
      <group position={[0, 2.05, 0.02]} rotation={[0, -headTurn + Math.sin(f * 0.05) * 0.04, Math.sin(f * 0.04) * 0.03]}>
        <Toon color="#F3DCC6" ow={0.03}>
          <sphereGeometry args={[0.5, 32, 24]} />
        </Toon>
        {/* beanie */}
        <Toon color={beanie} position={[0, 0.1, 0]} ow={0.03}>
          <sphereGeometry args={[0.53, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </Toon>
        <Toon color="#357A4C" position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} ow={0.04}>
          <torusGeometry args={[0.5, 0.1, 10, 40]} />
        </Toon>
        {Array.from({ length: 16 }).map((_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(a) * 0.605, 0.12, Math.cos(a) * 0.605]} rotation={[0, a, 0]}>
              <boxGeometry args={[0.015, 0.18, 0.01]} />
              <meshBasicMaterial color="#244F33" />
            </mesh>
          );
        })}
        {/* eyes */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.17, -0.02, 0.44]}>
            <mesh scale={[0.075, blink ? 0.01 : 0.11, 0.04]}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshBasicMaterial color="#1E1B22" />
            </mesh>
            {!blink ? (
              <mesh position={[0.025, 0.04, 0.035]}>
                <sphereGeometry args={[0.018, 8, 6]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            ) : null}
          </group>
        ))}
        {/* mouth */}
        <mesh position={[0, -0.24, 0.45]} scale={[0.08, 0.018 + talk * 0.05, 0.03]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshBasicMaterial color="#9E2C2C" />
        </mesh>
      </group>
    </group>
  );
};

const Inside: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const brick = brickTex();
  const conc = concreteTex();
  const lampOn = interpolate(f, [EVB.lamp, EVB.lamp + 4, EVB.lamp + 6, EVB.lamp + 9], [0, 1, 0.3, 1], clamp);
  const flicker = lampOn * (0.9 + 0.1 * Math.sin(f * 0.9) * Math.sin(f * 0.37));
  const cap = BCAPS.find((c) => f >= c.from && f < c.to && c.who === "bima");
  const talk = cap ? Math.abs(Math.sin((f - cap.from) * 0.7)) * (f < cap.to - 6 ? 1 : 0) : 0;
  const point = k(f, [B.shelf - 4, B.shelf + 12], [0, 1]);

  const pos = V(
    k(f, [B.inside, B.close, B.close + 40, B.shelf, B.shelf + 25], [0, 0, 0.15, 0.15, 0.4]),
    k(f, [B.inside, B.close, B.close + 40], [1.5, 1.5, 1.75]),
    k(f, [B.inside, B.close, B.close + 40, B.shelf, B.shelf + 25], [2.6, 2.4, 1.15, 1.15, 1.25]),
  );
  const look = lerpV(V(0, k(f, [B.inside, B.close + 40], [1.25, 1.75]), -1.3), V(2.1, 1.35, -1.6), k(f, [B.shelf, B.shelf + 25], [0, 1]));
  pos.x += Math.sin(f * 0.05) * 0.02;
  camera.position.copy(pos);
  camera.lookAt(look);

  return (
    <>
      <color attach="background" args={["#0A0908"]} />
      <ambientLight intensity={0.12 + 0.25 * flicker} color="#FFD9A8" />
      <pointLight position={[-1.8, 2.2, -1.2]} intensity={9 * flicker} distance={12} decay={1.3} color="#FFB869" />
      <pointLight position={[0.5, 2.6, 2]} intensity={2.2 * flicker} distance={8} color="#FFE2BE" />
      {/* room */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7, 7]} />
        <meshToonMaterial map={conc} color="#B8B2A6" />
      </mesh>
      <mesh position={[0, 3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7, 7]} />
        <meshToonMaterial map={conc} color="#A8A298" />
      </mesh>
      <mesh position={[0, 1.5, -2.6]}>
        <planeGeometry args={[7, 3]} />
        <meshToonMaterial map={brick} color="#FFFFFF" />
      </mesh>
      <mesh position={[-3, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[7, 3]} />
        <meshToonMaterial map={brick} color="#FFFFFF" />
      </mesh>
      <mesh position={[3, 1.5, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[7, 3]} />
        <meshToonMaterial map={brick} color="#FFFFFF" />
      </mesh>
      {/* lantern on a crate */}
      <ToonBox size={[0.8, 0.8, 0.7]} position={[-1.9, 0.4, -1.6]} color="#A57A4A" map={woodTex()} />
      <group position={[-1.9, 0.8, -1.6]}>
        <Toon color="#3A3A3A" position={[0, 0.06, 0]} ow={0.06}>
          <cylinderGeometry args={[0.16, 0.18, 0.12, 16]} />
        </Toon>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.36, 16]} />
          <meshBasicMaterial color={flicker > 0.2 ? "#FFD27A" : "#3A3020"} />
        </mesh>
        <Toon color="#3A3A3A" position={[0, 0.52, 0]} ow={0.06}>
          <coneGeometry args={[0.18, 0.15, 16]} />
        </Toon>
      </group>
      {/* shelf with supplies: lots of cans, ONE bottle of water */}
      <group position={[2.2, 0, -1.9]} rotation={[0, -0.5, 0]}>
        {[0.5, 1.1, 1.7].map((y) => (
          <ToonBox key={y} size={[1.5, 0.06, 0.5]} position={[0, y, 0]} color="#9A6B3F" map={woodTex()} t={0.02} />
        ))}
        {[-0.72, 0.72].map((x) => (
          <ToonBox key={x} size={[0.06, 2.0, 0.5]} position={[x, 1.0, 0]} color="#7A4E2C" t={0.02} />
        ))}
        {Array.from({ length: 7 }).map((_, i) => (
          <Toon key={i} color={["#C9483B", "#D9C25A", "#5A8ED0"][i % 3]} position={[-0.55 + (i % 4) * 0.32, i < 4 ? 0.62 : 1.22, 0]} ow={0.08}>
            <cylinderGeometry args={[0.1, 0.1, 0.2, 14]} />
          </Toon>
        ))}
        <group position={[0.35, 1.9, 0.05]}>
          <mesh>
            <cylinderGeometry args={[0.1, 0.1, 0.34, 16]} />
            <meshToonMaterial color="#8FD3FF" transparent opacity={0.8} />
          </mesh>
          <Toon color="#2E6FD0" position={[0, 0.22, 0]} ow={0.1}>
            <cylinderGeometry args={[0.045, 0.045, 0.08, 12]} />
          </Toon>
          <mesh position={[0, 0, 0.101]}>
            <planeGeometry args={[0.16, 0.12]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          {f >= B.shelf + 10 ? (
            <mesh position={[0, 0, -0.05]}>
              <sphereGeometry args={[0.35, 16, 12]} />
              <meshBasicMaterial color="#FFE9A8" transparent opacity={0.18 + 0.1 * Math.sin(f * 0.4)} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
          ) : null}
        </group>
      </group>
      <Bima f={f} talk={talk} point={point} />
    </>
  );
};

const World: React.FC = () => {
  const f = useCurrentFrame();
  return f < B.dark ? <Outside f={f} /> : f < B.inside ? <color attach="background" args={["#000"]} /> : <Inside f={f} />;
};

// ---------- overlays ----------
const Timer: React.FC = () => {
  const f = useCurrentFrame();
  const left = 24 * 3600 - 1 - Math.floor(f / 30);
  const hh = String(Math.floor(left / 3600)).padStart(2, "0"), mm = String(Math.floor((left % 3600) / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  const alarm = f >= B.end - 50 ? 0.5 + 0.5 * Math.sin(f * 0.5) : 0;
  const inK = interpolate(f, [4, 16], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 250 }}>
      <div style={{ opacity: inK, scale: String(0.8 + 0.2 * inK), background: "rgba(16,16,20,0.92)", border: `5px solid rgba(230,${70 - alarm * 40},${80 - alarm * 50},1)`, borderRadius: 22, padding: "10px 40px 12px", textAlign: "center", boxShadow: `0 8px 30px rgba(0,0,0,0.45), 0 0 ${alarm * 40}px rgba(255,60,60,0.8)` }}>
        <div style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, color: "#FF4D5E", fontSize: 34, letterSpacing: 12, marginLeft: 12 }}>BERTAHAN</div>
        <div style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, color: "#FFFFFF", fontSize: 96, lineHeight: 1.05, letterSpacing: 3 }}>{`${hh}:${mm}:${ss}`}</div>
      </div>
    </AbsoluteFill>
  );
};

const Caption: React.FC = () => {
  const f = useCurrentFrame();
  const c = BCAPS.find((x) => f >= x.from && f < x.to);
  if (!c) return null;
  const s = interpolate(f, [c.from, c.from + 6], [0.75, 1], { ...clamp, easing: Easing.bezier(0.34, 1.7, 0.64, 1) });
  const hiWords = c.hi.split(" ").filter(Boolean);
  const yellowAll = hiWords.length === 0 ? false : null;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 1150 }}>
      <div style={{ scale: String(s), maxWidth: 940, textAlign: "center", lineHeight: 1.08 }}>
        {c.text.toUpperCase().split(" ").map((w, i) => (
          <span key={i} style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, fontSize: 118, letterSpacing: 1, color: yellowAll === false ? "#FFFFFF" : hiWords.includes(w) ? "#FFD84A" : "#FFFFFF", WebkitTextStroke: "16px #17151A", paintOrder: "stroke fill", textShadow: "0 9px 0 #17151A, 0 0 26px rgba(0,0,0,0.6)", marginRight: 26, display: "inline-block" }}>
            {w}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Wind: React.FC = () => {
  const f = useCurrentFrame();
  if (f >= B.dark) return null;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}>
        {Array.from({ length: 16 }).map((_, i) => {
          const sp = 40 + hash(i) * 50;
          const x = ((f * sp + hash(i + 3) * 3000) % 3000) - 900;
          const y = hash(i + 5) * 2400 - 200 + x * 0.45;
          const len = 160 + hash(i + 7) * 320;
          return <line key={i} x1={x} y1={y} x2={x + len} y2={y + len * 0.45} stroke="#FFFFFF" strokeOpacity={0.35 + hash(i) * 0.3} strokeWidth={4 + hash(i + 1) * 5} strokeLinecap="round" />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  if (f < B.end) return null;
  const a = interpolate(f, [B.end, B.end + 12], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ background: `rgba(8,6,6,${0.55 * a})`, alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity: a, scale: String(0.9 + 0.1 * a), textAlign: "center", fontFamily: "Oswald, sans-serif", fontWeight: 700 }}>
        <div style={{ fontSize: 132, color: "#FFD84A", WebkitTextStroke: "16px #17151A", paintOrder: "stroke fill", letterSpacing: 2 }}>BERSAMBUNG...</div>
        <div style={{ fontSize: 46, color: "#FFFFFF", letterSpacing: 6, marginTop: 10 }}>BERTAHAN 24 JAM · PART 1</div>
      </div>
    </AbsoluteFill>
  );
};

export const BunkerFilm: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const black = f >= B.dark && f < B.inside ? 1 : interpolate(f, [B.inside, B.inside + 16], [0.9, 0], clamp) * (f >= B.inside ? 1 : 0);
  const fadeOut = interpolate(f, [BUNKER_DURATION - 10, BUNKER_DURATION], [0, 1], clamp);
  const warm = f >= B.inside;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: 62, position: [0, 1.6, 10], near: 0.03, far: 400 }}>
        <World />
      </ThreeCanvas>
      <Wind />
      <AbsoluteFill style={{ background: warm ? "radial-gradient(ellipse at 45% 45%, rgba(0,0,0,0) 45%, rgba(20,8,0,0.7) 100%)" : "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,16,10,0.55) 100%)" }} />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: Math.min(1, black + fadeOut) }} />
      <Timer />
      <Caption />
      <EndCard />
      <Audio src={staticFile("bunker.wav")} />
    </AbsoluteFill>
  );
};
