// "TERDAMPAR" full episode (64 s): escape the mothership -> pilot the small ship -> crash -> stranded.
import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import "@fontsource/oswald/700.css";
import { canvasTex, Hand, hash, Limb, Toon, ToonBox } from "../bunker/toon3d";
import { Glow, nebulaTex, planetTex, Stars } from "../v2/fx";
import { StrandedFilm, STRANDED_DURATION } from "../stranded/Stranded";

export const ACT = { ship: 0, pilot: 690, land: 1260 } as const;
export const FULL_DURATION = ACT.land + STRANDED_DURATION; // 1920 = 64 s

// act 1 timeline (frames inside act 1)
const A = { exterior: 0, corridor: 150, door: 455, hangar: 480, blast: 620, end: 690 } as const;
// act 2 timeline (frames inside act 2)
const P = { launch: 0, space: 110, hit: 235, entry: 300, clouds: 400, pull: 505, impact: 562, end: 570 } as const;

type Cap = { from: number; to: number; text: string; hi: string };
const CAPS1: Cap[] = [
  { from: 10, to: 74, text: "Kapal induk kita diserang!", hi: "DISERANG!" },
  { from: 78, to: 146, text: "Harus kabur sekarang!", hi: "KABUR" },
  { from: 158, to: 236, text: "Lari ke hangar!", hi: "HANGAR!" },
  { from: 244, to: 318, text: "Lambung kapal mulai jebol!", hi: "JEBOL!" },
  { from: 326, to: 396, text: "Lewat sini, cepat!", hi: "CEPAT!" },
  { from: 402, to: 470, text: "Pintunya mau tertutup!", hi: "TERTUTUP!" },
  { from: 486, to: 560, text: "Itu dia! Kapal kecil!", hi: "KAPAL KECIL!" },
  { from: 566, to: 686, text: "Masuk! Nyalakan mesin!", hi: "MESIN!" },
];
const CAPS2: Cap[] = [
  { from: 4, to: 58, text: "Pegangan, Bima!", hi: "PEGANGAN," },
  { from: 62, to: 108, text: "Meluncur!!", hi: "MELUNCUR!!" },
  { from: 122, to: 184, text: "Awas, puing!", hi: "PUING!" },
  { from: 188, to: 232, text: "Belok kiri!!", hi: "KIRI!!" },
  { from: 238, to: 298, text: "Kita kena! Mesin rusak!", hi: "MESIN RUSAK!" },
  { from: 304, to: 372, text: "Masuk atmosfer!", hi: "ATMOSFER!" },
  { from: 376, to: 440, text: "Tahan... tahan!", hi: "TAHAN..." },
  { from: 446, to: 502, text: "Kita akan jatuh!", hi: "JATUH!" },
  { from: 506, to: 560, text: "Tarik ke atas!!", hi: "ATAS!!" },
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const k = (f: number, a: number[], b: number[]) => interpolate(f, a, b, { ...clamp, easing: ease });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tx = (v: THREE.Vector3) => v.toArray() as [number, number, number];

// ---------- shared pieces ----------
const Beam: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; color: string; w?: number }> = ({ a, b, color, w = 0.25 }) => {
  const d = new THREE.Vector3().subVectors(b, a);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
  return (
    <group position={tx(a.clone().add(b).multiplyScalar(0.5))} quaternion={q}>
      <mesh>
        <cylinderGeometry args={[w, w, d.length(), 8]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[w * 2.6, w * 2.6, d.length(), 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
};

const Boom: React.FC<{ p: THREE.Vector3; t: number; size: number }> = ({ p, t, size }) => {
  if (t < 0 || t > 1) return null;
  const r = size * (0.3 + Math.pow(t, 0.4) * 0.9);
  return (
    <group position={tx(p)}>
      <Toon color={t < 0.3 ? "#FFF1A8" : t < 0.6 ? "#FFB23D" : "#FF6A2B"} scale={r} ow={0.04}>
        <icosahedronGeometry args={[1, 1]} />
      </Toon>
      <Toon color="#5A4E48" position={[r * 0.4, r * 0.3, -r * 0.3]} scale={r * 0.6 * t} ow={0.05}>
        <icosahedronGeometry args={[1, 1]} />
      </Toon>
      <Glow size={r * 5} color="#FF8A3D" opacity={1 - t} />
    </group>
  );
};

// Bima, full body (seen running ahead of us, or in the co-pilot seat)
const BimaBody: React.FC<{ f: number; run?: boolean; turn?: number; talk?: number; sit?: boolean; scale?: number }> = ({ f, run, turn = 0, talk = 0, sit, scale = 1 }) => {
  const ph = run ? f * 0.45 : 0;
  const sw = Math.sin(ph) * 0.7;
  const jacket = "#E0A43A", jacketD = "#C98A28";
  const bob = run ? Math.abs(Math.sin(ph)) * 0.08 : 0;
  const leg = (s: number) => {
    const a = s * sw;
    const hip = V(s * 0.2, 0.9, 0);
    const knee = sit ? V(s * 0.22, 0.75, 0.55) : V(s * 0.2, 0.48, Math.sin(a) * 0.35);
    const foot = sit ? V(s * 0.24, 0.1, 0.62) : V(s * 0.2, 0.06 + Math.max(0, -Math.sin(a)) * 0.15, Math.sin(a) * 0.55 - 0.1);
    return (
      <group key={s}>
        <Limb a={hip} b={knee} r={0.13} color="#34485E" />
        <Limb a={knee} b={foot} r={0.12} color="#34485E" />
      </group>
    );
  };
  return (
    <group scale={scale} position={[0, bob, 0]}>
      {leg(-1)}
      {leg(1)}
      <Toon color={jacket} position={[0, 1.35, 0]} scale={[1, 1, 0.82]} ow={0.04}>
        <capsuleGeometry args={[0.44, 0.5, 8, 20]} />
      </Toon>
      {[1.1, 1.36, 1.62].map((y) => (
        <Toon key={y} color={jacketD} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.82, 1]} ow={0.08}>
          <torusGeometry args={[0.45, 0.04, 8, 32]} />
        </Toon>
      ))}
      {[-1, 1].map((s) => {
        const sh = V(s * 0.46, 1.68, 0);
        const hand = sit ? V(s * 0.3, 1.15, 0.5) : V(s * 0.5, 1.15, -s * sw * 0.45);
        return (
          <group key={s}>
            <Limb a={sh} b={hand} r={0.14} color={jacket} rings={2} ringColor={jacketD} />
            <Hand position={hand} s={1.2} color="#F0D2B8" />
          </group>
        );
      })}
      <group position={[0, 2.3, 0]} rotation={[0, turn, 0]}>
        <Toon color="#F3DCC6" ow={0.03}>
          <sphereGeometry args={[0.5, 32, 24]} />
        </Toon>
        <Toon color="#3F8F5A" position={[0, 0.1, 0]} ow={0.03}>
          <sphereGeometry args={[0.53, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </Toon>
        <Toon color="#357A4C" position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} ow={0.04}>
          <torusGeometry args={[0.5, 0.1, 10, 40]} />
        </Toon>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.17, -0.02, 0.44]} scale={[0.075, (f + 7) % 70 < 3 ? 0.01 : 0.12, 0.04]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshBasicMaterial color="#1E1B22" />
          </mesh>
        ))}
        <mesh position={[0, -0.24, 0.45]} scale={[0.1, 0.025 + talk * 0.07, 0.03]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshBasicMaterial color="#9E2C2C" />
        </mesh>
      </group>
    </group>
  );
};

const talkFor = (f: number, caps: Cap[], idx: number[]) => {
  for (const i of idx) { const c = caps[i]; if (f >= c.from && f < c.to - 4) return Math.abs(Math.sin((f - c.from) * 0.75)); }
  return 0;
};

// the two capital ships fighting
const Mothership: React.FC<{ f: number; dmg: number }> = ({ f, dmg }) => (
  <group>
    <ToonBox size={[44, 6, 10]} color="#C9CED6" />
    <ToonBox size={[30, 4, 8]} position={[-2, 4.5, 0]} color="#B5BBC4" />
    <ToonBox size={[8, 5, 6]} position={[-10, 8, 0]} color="#D7DCE3" />
    <ToonBox size={[10, 2.5, 14]} position={[16, -1, 0]} color="#9AA2AE" />
    {Array.from({ length: 16 }).map((_, i) => (
      <mesh key={i} position={[-20 + i * 2.6, 0.5, 5.05]}>
        <boxGeometry args={[1.2, 0.5, 0.05]} />
        <meshBasicMaterial color={(f + i * 9) % 40 < 30 ? "#8FD3FF" : "#2A4A6A"} toneMapped={false} />
      </mesh>
    ))}
    {/* engines */}
    {[-2, 0, 2].map((y) => (
      <group key={y} position={[-23, y, 0]}>
        <Glow size={6} color="#5FB8FF" opacity={0.9} />
      </group>
    ))}
    {/* hull fires */}
    {Array.from({ length: Math.floor(dmg * 6) }).map((_, i) => (
      <Toon key={i} color={i % 2 ? "#FF6A2B" : "#FFB23D"} position={[-14 + i * 6, 3 + (i % 2) * 2, 5]} scale={[1, 1.4 + 0.3 * Math.sin(f * 0.5 + i), 1]} ow={0.06}>
        <coneGeometry args={[0.8, 2, 8]} />
      </Toon>
    ))}
  </group>
);

const EnemyShip: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Toon color="#5A2A30" rotation={[0, 0, Math.PI / 2]} scale={[6, 26, 6]} ow={0.02}>
      <coneGeometry args={[1, 1, 4]} />
    </Toon>
    <ToonBox size={[12, 3, 16]} position={[4, 0, 0]} color="#4A2228" />
    <ToonBox size={[6, 6, 3]} position={[6, 3, 0]} color="#6E2E34" />
    {Array.from({ length: 6 }).map((_, i) => (
      <mesh key={i} position={[-6 + i * 3, -1, 3.1]}>
        <boxGeometry args={[0.8, 0.4, 0.05]} />
        <meshBasicMaterial color={(f + i * 5) % 30 < 20 ? "#FF4D4D" : "#5A1A1A"} toneMapped={false} />
      </mesh>
    ))}
    <Glow position={[14, 0, 0]} size={7} color="#FF5A3D" opacity={0.8} />
  </group>
);

// ---------- ACT 1a: the battle outside ----------
const Exterior: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  camera.position.set(k(f, [0, 150], [-10, 2]), k(f, [0, 150], [8, 4]), k(f, [0, 150], [40, 30]));
  camera.lookAt(k(f, [0, 150], [-6, 2]), 2, -8);
  const shots = Array.from({ length: 14 }).map((_, i) => ({ t: 6 + i * 10, up: i % 3 !== 0 }));
  const OUR = V(-14, 0, 0), ENEMY = V(22, 10, -30);
  return (
    <>
      <primitive attach="background" object={nebulaTex("battle", ["#04040A", "#3A1020", "#14244A"], 61)} />
      <Stars seed={61} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[10, 12, 20]} intensity={2.2} color="#FFE6D0" />
      <group position={tx(OUR)} rotation={[0, 0.25, 0.04]}>
        <Mothership f={f} dmg={k(f, [0, 150], [0.2, 1])} />
      </group>
      <group position={tx(ENEMY)} rotation={[0.1, -0.5, -0.1]}>
        <EnemyShip f={f} />
      </group>
      {shots.map((s, i) => {
        const a = f - s.t;
        if (a < 0 || a > 7) return null;
        const from = s.up ? ENEMY.clone().add(V(-8, -1, 4)) : OUR.clone().add(V(10, 3, 5));
        const to = s.up ? OUR.clone().add(V(-12 + hash(i) * 24, 2, 5)) : ENEMY.clone().add(V(hash(i) * 6, 0, 0));
        return <Beam key={i} a={from} b={from.clone().lerp(to, Math.min(1, a / 3))} color={s.up ? "#FF3B3B" : "#4FB8FF"} w={0.18} />;
      })}
      {shots.filter((s) => s.up).map((s, i) => (
        <Boom key={i} p={OUR.clone().add(V(-12 + hash(i * 2) * 24, 2 + hash(i) * 3, 5.5))} t={(f - s.t - 3) / 24} size={2.5} />
      ))}
    </>
  );
};

// ---------- ACT 1b: running through the corridor ----------
const Corridor: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const t = f - A.corridor;
  const z = -t * 0.16;
  const bob = Math.abs(Math.sin(f * 0.45)) * 0.07;
  const blastShake = f >= 300 && f < 330 ? 0.08 * (1 - (f - 300) / 30) : 0.012;
  camera.position.set(Math.sin(f * 2.1) * blastShake, 1.6 + bob + Math.cos(f * 1.7) * blastShake, z);
  camera.lookAt(Math.sin(f * 0.05) * 0.2, 1.5, z - 5);
  camera.updateMatrixWorld();
  const alarm = 0.5 + 0.5 * Math.sin(f * 0.35);
  const segs = 34;
  const doorClose = k(f, [400, A.door + 10], [0, 1]);
  const doorZ = -(A.door - A.corridor) * 0.16 - 0.8;
  const pump = Math.sin(f * 0.45) * 0.07;
  const bimaZ = z - 4.6;
  return (
    <>
      <color attach="background" args={["#0A0608"]} />
      <ambientLight intensity={0.25} />
      <pointLight position={[0, 2.7, z - 3]} intensity={6 + alarm * 10} distance={14} color="#FF3B30" />
      <pointLight position={[0, 2.5, z + 1]} intensity={3} distance={8} color="#FFD9C4" />
      {Array.from({ length: segs }).map((_, i) => {
        const sz = -i * 2;
        return (
          <group key={i} position={[0, 0, sz]}>
            <ToonBox size={[3.4, 0.2, 2]} position={[0, -0.1, 0]} color="#3A3F48" t={0.02} />
            <ToonBox size={[3.4, 0.2, 2]} position={[0, 3.1, 0]} color="#2E333B" t={0.02} />
            <ToonBox size={[0.2, 3.2, 2]} position={[-1.8, 1.5, 0]} color="#565E6A" t={0.02} />
            <ToonBox size={[0.2, 3.2, 2]} position={[1.8, 1.5, 0]} color="#565E6A" t={0.02} />
            <ToonBox size={[0.35, 3.2, 0.3]} position={[-1.65, 1.5, 0.9]} color="#6E7886" t={0.02} />
            <ToonBox size={[0.35, 3.2, 0.3]} position={[1.65, 1.5, 0.9]} color="#6E7886" t={0.02} />
            <mesh position={[0, 2.98, 0]}>
              <boxGeometry args={[0.5, 0.05, 1.4]} />
              <meshBasicMaterial color={`rgb(255,${Math.round(60 + 60 * (1 - alarm))},${Math.round(50 + 40 * (1 - alarm))})`} toneMapped={false} />
            </mesh>
            <Toon color="#8A6A3A" position={[-1.55, 2.5, 0]} rotation={[Math.PI / 2, 0, 0]} ow={0.1}>
              <cylinderGeometry args={[0.08, 0.08, 2, 8]} />
            </Toon>
            {i % 5 === 2 ? (
              <mesh position={[1.69, 1.9, 0]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[0.9, 0.35]} />
                <meshBasicMaterial color={(f + i * 3) % 24 < 14 ? "#FFD84A" : "#3A2A10"} toneMapped={false} />
              </mesh>
            ) : null}
          </group>
        );
      })}
      {/* sparks from a broken panel */}
      {[-14, -26, -40].map((sz, j) =>
        Array.from({ length: 8 }).map((_, i) => {
          const life = ((f * 0.06 + hash(i + j * 9)) % 1);
          return (
            <mesh key={`${j}-${i}`} position={[1.55 - life * 0.6 * hash(i), 2.6 - life * life * 2.4, sz + (hash(i + 4) - 0.5) * 0.8]}>
              <boxGeometry args={[0.04, 0.12, 0.04]} />
              <meshBasicMaterial color="#FFE27A" toneMapped={false} />
            </mesh>
          );
        }),
      )}
      {/* explosion behind a wall panel ahead */}
      <Boom p={V(-1.2, 1.6, -27)} t={(f - 298) / 26} size={1.3} />
      {/* the blast door closing at the end */}
      {[-1, 1].map((s) => (
        <ToonBox key={s} size={[1.8, 3.2, 0.3]} position={[s * (0.9 + (1 - doorClose) * 1.6), 1.5, doorZ]} color="#7A828E" />
      ))}
      <mesh position={[0, 1.5, doorZ - 0.2]}>
        <planeGeometry args={[3.2, 3]} />
        <meshBasicMaterial color="#1A1D24" />
      </mesh>
      {/* Bima runs ahead, then looks back */}
      {f < A.door - 8 ? (
        <group position={[0.55, 0, bimaZ]} rotation={[0, Math.PI, 0]}>
          <BimaBody f={f} scale={0.85} run turn={f >= 326 && f < 396 ? -Math.PI * 0.85 : 0} talk={talkFor(f, CAPS1, [4])} />
        </group>
      ) : null}
      {/* our pumping arms */}
      <group position={camera.position} quaternion={camera.quaternion}>
        <Limb a={V(-0.36, -0.55, 0.2)} b={V(-0.3, -0.28 + pump, -0.5)} r={0.085} color="#3D5A78" />
        <Limb a={V(0.36, -0.55, 0.2)} b={V(0.3, -0.28 - pump, -0.5)} r={0.085} color="#3D5A78" />
        <Hand position={V(-0.3, -0.26 + pump, -0.56)} rotation={[-0.4, 0, -0.3]} grip={1} s={0.9} />
        <Hand position={V(0.3, -0.26 - pump, -0.56)} rotation={[-0.4, 0, 0.3]} grip={1} s={0.9} />
      </group>
    </>
  );
};

// the small ship (matches the crashed pod in act 3: white with an orange ring)
const SmallShip: React.FC<{ ramp: number }> = ({ ramp }) => (
  <group>
    <group rotation={[Math.PI / 2, 0, 0]}>
      <Toon color="#F2F2EE" ow={0.02}>
        <capsuleGeometry args={[1.5, 3.4, 8, 24]} />
      </Toon>
      <Toon color="#E8742C" position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]} ow={0.03}>
        <torusGeometry args={[1.52, 0.16, 8, 36]} />
      </Toon>
    </group>
    <Toon color="#7FC6F0" position={[0, 0.7, -2.9]} rotation={[-0.5, 0, 0]} scale={[1, 0.6, 1]} ow={0.04}>
      <sphereGeometry args={[0.9, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
    </Toon>
    {[-1, 1].map((s) => (
      <ToonBox key={s} size={[2.4, 0.18, 1.6]} position={[s * 2.4, -0.4, 0.6]} rotation={[0, 0, s * -0.15]} color="#D9D6CE" />
    ))}
    <Glow position={[0, 0, 3.4]} size={2.5} color="#5FB8FF" opacity={0.7} />
    {/* ramp at the back */}
    <group position={[0, -1.3, 2.2]} rotation={[ramp * -0.55, 0, 0]}>
      <ToonBox size={[1.6, 0.12, 2.4]} position={[0, 0, 1.2]} color="#9AA2AE" />
    </group>
    <mesh position={[0, -0.6, 2.4]}>
      <planeGeometry args={[1.4, 1.4]} />
      <meshBasicMaterial color="#14161C" />
    </mesh>
  </group>
);

// ---------- ACT 1c: the hangar ----------
const Hangar: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const run = k(f, [A.hangar, 640], [0, 1]);
  const bob = f < 640 ? Math.abs(Math.sin(f * 0.45)) * 0.07 : 0;
  const shake = f >= A.blast && f < A.blast + 25 ? 0.1 * (1 - (f - A.blast) / 25) : 0.01;
  // run to the ramp (behind the ship), then up it into the dark hatch
  const pos = V(Math.sin(f * 2) * shake + k(f, [A.hangar, 560], [0, 1.0]), 1.6 + bob + run * 0.6 + Math.cos(f * 1.6) * shake, interpolate(run, [0, 1], [16, 6.2]));
  camera.position.copy(pos);
  camera.lookAt(k(f, [A.hangar, 520, 600], [-1.5, 0, 0]), k(f, [A.hangar, 600, A.end], [1.2, 0.4, -0.2]), 0);
  const dark = k(f, [640, 675], [0, 1]);
  return (
    <>
      <color attach="background" args={["#0C0A0E"]} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[4, 10, 8]} intensity={1.6} color="#FFE6D0" />
      <pointLight position={[0, 6, 4]} intensity={6 + 6 * (0.5 + 0.5 * Math.sin(f * 0.35))} distance={30} color="#FF4A3A" />
      {/* hangar room */}
      <ToonBox size={[24, 0.3, 30]} position={[0, -0.15, 0]} color="#4A505A" />
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[-8 + i * 2.3, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.5, 30]} />
          <meshBasicMaterial color={i % 2 ? "#D9B23A" : "#2A2A2A"} />
        </mesh>
      ))}
      <ToonBox size={[24, 14, 0.4]} position={[0, 7, -14]} color="#3A3F48" />
      <ToonBox size={[0.4, 14, 30]} position={[-12, 7, 0]} color="#454B55" />
      <ToonBox size={[0.4, 14, 30]} position={[12, 7, 0]} color="#454B55" />
      {/* the open bay with space and the battle outside */}
      <mesh position={[0, 6, -13.7]}>
        <planeGeometry args={[14, 8]} />
        <meshBasicMaterial map={nebulaTex("battle", ["#04040A", "#3A1020", "#14244A"], 61)} toneMapped={false} />
      </mesh>
      {f % 40 < 6 ? <Beam a={V(-7, 9, -13.5)} b={V(7, 3, -13.5)} color="#FF3B3B" w={0.08} /> : null}
      {/* crates */}
      {[[-7, -4], [-8, 3], [7, -6], [8, 5]].map(([x, z], i) => (
        <ToonBox key={i} size={[1.6, 1.6, 1.6]} position={[x, 0.8, z]} color={i % 2 ? "#5A7A4A" : "#8A6A3A"} />
      ))}
      <group position={[0, 1.8, 0]}>
        <SmallShip ramp={1} />
      </group>
      {/* explosion through the left wall */}
      <Boom p={V(-10, 5, -6)} t={(f - A.blast) / 30} size={3.5} />
      {/* Bima already climbing the ramp */}
      {f < 600 ? (
        <group position={[0.2, k(f, [A.hangar, 560], [0, 0.9]), k(f, [A.hangar, 560], [11, 4.6])]} rotation={[0, Math.PI, 0]}>
          <BimaBody f={f} run />
        </group>
      ) : null}
      <mesh position={[0, 0, -0.3]} visible={false}>
        <boxGeometry args={[1, 1, 1]} />
      </mesh>
      {dark > 0 ? (
        <mesh position={tx(pos.clone().add(V(0, 0, -0.2)))}>
          <sphereGeometry args={[0.15, 8, 6]} />
          <meshBasicMaterial color="#000" transparent opacity={dark} side={THREE.BackSide} depthTest={false} />
        </mesh>
      ) : null}
    </>
  );
};

const Act1World: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.corridor) return <Exterior f={f} />;
  if (f < A.hangar) return <Corridor f={f} />;
  return <Hangar f={f} />;
};

// ---------- ACT 2: piloting the small ship ----------
const dashScreen = (key: string) => {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 160;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return { cv, t, key };
};
const screens = { alt: dashScreen("alt"), radar: dashScreen("radar") };

const Cockpit: React.FC<{ f: number; damaged: number; alt: number; pull: number }> = ({ f, damaged, alt, pull }) => {
  // altitude / status screen
  const c = screens.alt.cv.getContext("2d")!;
  c.fillStyle = damaged > 0 && f % 16 < 8 ? "#3A0A0A" : "#0E1A2A";
  c.fillRect(0, 0, 256, 160);
  c.textAlign = "center";
  c.fillStyle = damaged > 0 ? "#FF5A5A" : "#6CD8FF";
  c.font = "bold 24px monospace";
  c.fillText(damaged > 0 ? "MESIN RUSAK" : "SISTEM OK", 128, 40);
  c.font = "bold 44px monospace";
  c.fillText(alt > 0 ? `${Math.round(alt)} m` : "-----", 128, 104);
  c.font = "bold 18px monospace";
  c.fillText("KETINGGIAN", 128, 140);
  screens.alt.t.needsUpdate = true;
  const r = screens.radar.cv.getContext("2d")!;
  r.fillStyle = "#06180E";
  r.fillRect(0, 0, 256, 160);
  r.strokeStyle = "#3CFF8E";
  r.lineWidth = 2;
  for (const rr of [30, 55, 75]) { r.beginPath(); r.arc(128, 80, rr, 0, 7); r.stroke(); }
  const a = f * 0.12;
  r.beginPath(); r.moveTo(128, 80); r.lineTo(128 + Math.cos(a) * 75, 80 + Math.sin(a) * 75); r.stroke();
  for (let i = 0; i < 5; i++) { r.fillStyle = "#FF5A5A"; r.fillRect(128 + (hash(i) - 0.5) * 120, 80 + (hash(i + 3) - 0.5) * 110, 6, 6); }
  screens.radar.t.needsUpdate = true;
  const warn = damaged > 0 && f % 14 < 7;
  // the yoke: pulled back at the end
  const yokeZ = -0.62 + pull * 0.12, yokeY = -0.34 - pull * 0.02;
  return (
    <group position={[0, 0.1, 0]}>
      {/* window frame struts */}
      <ToonBox size={[0.08, 1.6, 0.08]} position={[-0.75, 0.25, -0.9]} rotation={[0, 0, 0.35]} color="#3A3F48" t={0.01} />
      <ToonBox size={[0.08, 1.6, 0.08]} position={[0.75, 0.25, -0.9]} rotation={[0, 0, -0.35]} color="#3A3F48" t={0.01} />
      <ToonBox size={[2.4, 0.1, 0.1]} position={[0, 0.82, -0.85]} color="#3A3F48" t={0.01} />
      {/* dashboard */}
      <ToonBox size={[2.6, 0.5, 0.6]} position={[0, -0.55, -0.95]} rotation={[0.35, 0, 0]} color="#2E333B" t={0.015} />
      <mesh position={[-0.13, -0.36, -0.78]} rotation={[-0.75, 0, 0]}>
        <planeGeometry args={[0.22, 0.14]} />
        <meshBasicMaterial map={screens.alt.t} toneMapped={false} />
      </mesh>
      <mesh position={[0.13, -0.36, -0.78]} rotation={[-0.75, 0, 0]}>
        <planeGeometry args={[0.22, 0.14]} />
        <meshBasicMaterial map={screens.radar.t} toneMapped={false} />
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[-0.28 + i * 0.08, -0.47, -0.66]} rotation={[-0.75, 0, 0]}>
          <boxGeometry args={[0.08, 0.04, 0.02]} />
          <meshBasicMaterial color={warn && i % 2 ? "#FF3B3B" : ["#5FE3FF", "#FFD54F", "#69F0AE"][i % 3]} toneMapped={false} />
        </mesh>
      ))}
      {warn ? <Glow position={[0, 0.6, -0.8]} size={1.2} color="#FF2A2A" opacity={0.6} /> : null}
      {/* yoke + our hands */}
      <group position={[0, yokeY, yokeZ]}>
        <ToonBox size={[0.05, 0.05, 0.4]} position={[0, -0.05, -0.2]} color="#1E2228" t={0.01} />
        <ToonBox size={[0.28, 0.05, 0.05]} color="#2A2E33" t={0.01} />
        {[-1, 1].map((s) => (
          <ToonBox key={s} size={[0.05, 0.16, 0.05]} position={[s * 0.14, 0.05, 0]} color="#2A2E33" t={0.01} />
        ))}
      </group>
      <Limb a={V(-0.3, -0.8, 0.15)} b={V(-0.14, yokeY + 0.04, yokeZ + 0.06)} r={0.075} color="#3D5A78" />
      <Limb a={V(0.3, -0.8, 0.15)} b={V(0.14, yokeY + 0.04, yokeZ + 0.06)} r={0.075} color="#3D5A78" />
      <Hand position={V(-0.14, yokeY + 0.07, yokeZ + 0.02)} rotation={[-0.3, 0, -0.2]} grip={1} s={0.5} />
      <Hand position={V(0.14, yokeY + 0.07, yokeZ + 0.02)} rotation={[-0.3, 0, 0.2]} grip={1} s={0.5} />
      {/* Bima in the co-pilot seat */}
      <group position={[1.05, -1.95, -0.55]} rotation={[0, -0.5, 0]} scale={0.62}>
        <BimaBody f={f} sit turn={0.5} talk={talkFor(f, CAPS2, [7])} />
      </group>
      {/* sparks inside after the hit */}
      {damaged > 0
        ? Array.from({ length: 10 }).map((_, i) => {
            const life = ((f * 0.07 + hash(i)) % 1);
            return (
              <mesh key={i} position={[-0.9 + hash(i + 2) * 0.3, 0.7 - life * life * 1.2, -0.7 + hash(i + 5) * 0.2]}>
                <boxGeometry args={[0.012, 0.04, 0.012]} />
                <meshBasicMaterial color="#FFE27A" toneMapped={false} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

const groundTex = () =>
  canvasTex("fields", 512, 512, (c) => {
    c.fillStyle = "#A88E52";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = ["#C9A646", "#E2C15A", "#8FAE55", "#B89A50"][i % 4];
      c.fillRect(hash(i) * 512, hash(i + 1) * 512, 60 + hash(i + 2) * 140, 40 + hash(i + 3) * 120);
    }
    for (let i = 0; i < 40; i++) { c.fillStyle = "#8E8C86"; c.beginPath(); c.arc(hash(i * 3) * 512, hash(i * 5) * 512, 3 + hash(i) * 6, 0, 7); c.fill(); }
  }, [8, 8]);

const Act2World: React.FC = () => {
  const f = useCurrentFrame();
  const { camera } = useThree();
  const damaged = f >= P.hit ? 1 : 0;
  const pull = k(f, [P.pull, P.pull + 20], [0, 1]);
  const hitShake = f >= P.hit && f < P.hit + 30 ? 0.08 * (1 - (f - P.hit) / 30) : 0;
  const entryShake = f >= P.entry && f < P.impact ? 0.03 + 0.03 * Math.sin(f * 0.2) : 0;
  const sh = hitShake + entryShake + 0.004;
  let alt = 0;
  // --- where the ship is ---
  let pos = V(0, 0, 0), look = V(0, 0, -10), roll = 0;
  if (f < P.space) {
    const z = -Math.pow(f / P.space, 2) * 70;
    pos = V(0, 1.6, z);
    look = V(0, 1.6, z - 10);
  } else if (f < P.entry) {
    const t = f - P.space;
    pos = V(Math.sin(t * 0.03) * 2, 0, -100 - t * 1.2);
    roll = k(f, [150, 165, 185, 195, 205, 220], [0, 0.35, 0.35, -0.5, -0.5, 0]);
    look = pos.clone().add(V(-roll * 6, 0, -10));
  } else {
    const u = (f - P.entry) / (P.impact - P.entry);
    alt = Math.max(0, 9000 * Math.pow(1 - u, 1.6));
    pos = V(0, 4 + alt / 60, -u * 400);
    const pitch = interpolate(pull, [0, 1], [-0.55, -0.1]);
    look = pos.clone().add(V(Math.sin(f * 0.07) * 0.6, Math.sin(pitch) * 10, -10));
    roll = Math.sin(f * 0.09) * 0.12;
  }
  pos.x += Math.sin(f * 2.3) * sh;
  pos.y += Math.cos(f * 1.9) * sh;
  camera.position.copy(pos);
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.lookAt(look);
  camera.updateMatrixWorld();
  const inAtmo = f >= P.clouds;
  const fire = f >= P.entry && f < P.clouds + 40 ? k(f, [P.entry, P.entry + 30, P.clouds, P.clouds + 40], [0, 1, 1, 0]) : 0;
  return (
    <>
      {inAtmo ? <color attach="background" args={["#8EC0E8"]} /> : <primitive attach="background" object={nebulaTex("battle", ["#04040A", "#3A1020", "#14244A"], 61)} />}
      {inAtmo ? <fog attach="fog" args={["#CFE2F0", 40, 380]} /> : null}
      {!inAtmo ? <Stars seed={71} /> : null}
      <ambientLight intensity={0.5} />
      <directionalLight position={[-10, 20, 10]} intensity={2} color="#FFF1D8" />
      <hemisphereLight args={["#DDEBFF", "#6A5A40", inAtmo ? 0.8 : 0.2]} />
      {/* launch tunnel (the hangar bay) */}
      {f < P.space
        ? Array.from({ length: 36 }).map((_, i) => (
            <group key={i} position={[0, 1.6, -i * 2.2]}>
              <ToonBox size={[0.4, 6, 1.2]} position={[-3.2, 0, 0]} color={i % 2 ? "#454B55" : "#565E6A"} />
              <ToonBox size={[0.4, 6, 1.2]} position={[3.2, 0, 0]} color={i % 2 ? "#454B55" : "#565E6A"} />
              <ToonBox size={[6.8, 0.4, 1.2]} position={[0, -3, 0]} color="#3A3F48" />
              <ToonBox size={[6.8, 0.4, 1.2]} position={[0, 3, 0]} color="#3A3F48" />
              <mesh position={[-2.95, 2.4, 0]}>
                <boxGeometry args={[0.05, 0.3, 0.8]} />
                <meshBasicMaterial color={i % 3 ? "#FFD84A" : "#FF3B3B"} toneMapped={false} />
              </mesh>
            </group>
          ))
        : null}
      {/* space: the battle behind, debris, lasers, the planet ahead */}
      {f >= P.space && f < P.entry ? (
        <>
          <group position={tx(pos.clone().add(V(0, -30, -260)))} scale={k(f, [P.space, P.entry], [1, 2.6])}>
            <mesh rotation={[0.3, f * 0.002, 0]}>
              <sphereGeometry args={[60, 64, 48]} />
              <meshStandardMaterial map={planetTex("earth2", { kind: "earth" }, 33)} />
            </mesh>
            <Glow size={170} color="#7FC4FF" opacity={0.45} />
          </group>
          {Array.from({ length: 30 }).map((_, i) => {
            const zz = -110 - i * 9;
            const p = V((hash(i) - 0.5) * 16, (hash(i + 1) - 0.5) * 10, zz);
            return (
              <Toon key={i} color={i % 3 ? "#7A828E" : "#C9CED6"} position={tx(p)} rotation={[f * 0.03 + i, f * 0.02, i]} scale={0.4 + hash(i + 2) * 1.6} ow={0.03}>
                <dodecahedronGeometry args={[1, 0]} />
              </Toon>
            );
          })}
          {[130, 158, 176, 205, 222].map((t, i) => {
            const a = f - t;
            if (a < 0 || a > 8) return null;
            const from = pos.clone().add(V(-12 + i * 6, 6 - i * 2, 8));
            return <Beam key={i} a={from} b={from.clone().add(V(14 - i * 5, -6 + i * 2, -40))} color="#FF3B3B" w={0.1} />;
          })}
          <Boom p={pos.clone().add(V(-1.5, 0.4, -3))} t={(f - P.hit) / 14} size={0.9} />
        </>
      ) : null}
      {/* the planet surface rushing up */}
      {f >= P.entry ? (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -250]}>
            <planeGeometry args={[1200, 1200]} />
            <meshToonMaterial map={groundTex()} />
          </mesh>
          {Array.from({ length: 10 }).map((_, i) => (
            <Toon key={i} color={i % 2 ? "#8FA3B8" : "#7F94AA"} position={[-300 + i * 70, 0, -520 - hash(i) * 60]} scale={[50, 60 + hash(i) * 40, 40]} ow={0.01}>
              <coneGeometry args={[1, 1, 7]} />
            </Toon>
          ))}
          {inAtmo
            ? Array.from({ length: 18 }).map((_, i) => (
                <Toon key={i} color="#FFFFFF" position={[(hash(i) - 0.5) * 160, 40 + hash(i + 1) * 60, -hash(i + 2) * 420]} scale={[14, 4, 10]} ow={0.02}>
                  <sphereGeometry args={[1, 12, 10]} />
                </Toon>
              ))
            : null}
        </>
      ) : null}
      {/* the cockpit is attached to the camera */}
      <group position={camera.position} quaternion={camera.quaternion}>
        <Cockpit f={f} damaged={damaged} alt={alt} pull={pull} />
        {fire > 0
          ? Array.from({ length: 12 }).map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return (
                <Toon key={i} color={i % 2 ? "#FFB23D" : "#FF6A2B"} position={[Math.cos(a) * 1.6, Math.sin(a) * 2.2, -2.2]} rotation={[0, 0, a - Math.PI / 2]} scale={[0.35, (0.9 + 0.4 * Math.sin(f * 0.8 + i)) * fire, 0.35]} ow={0.05} noOutline>
                  <coneGeometry args={[1, 2, 6]} />
                </Toon>
              );
            })
          : null}
      </group>
    </>
  );
};

// ---------- overlays ----------
const Caption: React.FC<{ caps: Cap[] }> = ({ caps }) => {
  const f = useCurrentFrame();
  const c = caps.find((x) => f >= x.from && f < x.to);
  if (!c) return null;
  const s = interpolate(f, [c.from, c.from + 6], [0.75, 1], { ...clamp, easing: Easing.bezier(0.34, 1.7, 0.64, 1) });
  const hi = c.hi.split(" ").filter(Boolean);
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 1150 }}>
      <div style={{ scale: String(s), maxWidth: 940, textAlign: "center", lineHeight: 1.08 }}>
        {c.text.toUpperCase().split(" ").map((w, i) => (
          <span key={i} style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, fontSize: 118, letterSpacing: 1, color: hi.includes(w) ? "#FFD84A" : "#FFFFFF", WebkitTextStroke: "16px #17151A", paintOrder: "stroke fill", textShadow: "0 9px 0 #17151A, 0 0 26px rgba(0,0,0,0.6)", marginRight: 26, display: "inline-block" }}>
            {w}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Hud: React.FC<{ label: string; value: string; danger: boolean }> = ({ label, value, danger }) => {
  const f = useCurrentFrame();
  const blink = danger && f % 20 < 10;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 250 }}>
      <div style={{ background: "rgba(16,16,20,0.92)", border: `5px solid ${danger ? "#E64B55" : "#4FB8FF"}`, borderRadius: 22, padding: "10px 40px 12px", textAlign: "center", boxShadow: `0 8px 30px rgba(0,0,0,0.45), 0 0 ${blink ? 30 : 0}px rgba(255,60,60,0.8)` }}>
        <div style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, color: danger ? "#FF4D5E" : "#7FC8FF", fontSize: 32, letterSpacing: 9, marginLeft: 9 }}>{label}</div>
        <div style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, color: "#FFFFFF", fontSize: 96, lineHeight: 1.05, letterSpacing: 3 }}>{value}</div>
      </div>
    </AbsoluteFill>
  );
};

const Act1: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const hull = Math.max(3, Math.round(interpolate(f, [0, A.end], [41, 3])));
  const flash = interpolate(f, [A.blast, A.blast + 3, A.blast + 14], [0, 0.8, 0], clamp) + interpolate(f, [298, 301, 312], [0, 0.6, 0], clamp);
  const cut = interpolate(f, [A.corridor - 4, A.corridor, A.corridor + 4], [0, 1, 0], clamp) + interpolate(f, [A.hangar - 4, A.hangar, A.hangar + 4], [0, 1, 0], clamp) + interpolate(f, [670, A.end], [0, 1], clamp);
  const alarmTint = f >= A.corridor && f < A.hangar ? 0.12 + 0.1 * Math.sin(f * 0.35) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: 62, position: [0, 1.6, 10], near: 0.03, far: 600 }}>
        <Act1World />
      </ThreeCanvas>
      <AbsoluteFill style={{ backgroundColor: "#FF2020", opacity: alarmTint, mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(10,0,0,0.6) 100%)" }} />
      <AbsoluteFill style={{ backgroundColor: "#FFF2E0", opacity: flash }} />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: Math.min(1, cut) }} />
      <Hud label="LAMBUNG KAPAL INDUK" value={`${hull}%`} danger={hull < 25 || f % 40 < 20} />
      <Caption caps={CAPS1} />
    </AbsoluteFill>
  );
};

const Act2: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const flash = interpolate(f, [P.space - 4, P.space, P.space + 10], [0, 1, 0], clamp) + interpolate(f, [P.hit, P.hit + 2, P.hit + 12], [0, 0.7, 0], clamp) + interpolate(f, [P.impact - 2, P.impact, P.end], [0, 1, 1], clamp);
  const heat = f >= P.entry && f < P.clouds + 40 ? k(f, [P.entry, P.entry + 30, P.clouds, P.clouds + 40], [0, 0.35, 0.35, 0]) : 0;
  const u = (f - P.entry) / (P.impact - P.entry);
  const alt = f < P.entry ? null : Math.max(0, Math.round(9000 * Math.pow(1 - Math.min(1, u), 1.6)));
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: 66, position: [0, 1.6, 0], near: 0.02, far: 1500 }}>
        <Act2World />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, rgba(255,140,40,0) 30%, rgba(255,90,20,${heat}) 100%)` }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
      <AbsoluteFill style={{ backgroundColor: f >= P.impact - 2 ? "#FFFFFF" : "#FFF2E0", opacity: Math.min(1, flash) }} />
      {alt === null ? <Hud label={f >= P.hit ? "PERINGATAN" : "STATUS"} value={f >= P.hit ? "MESIN RUSAK" : "MELUNCUR"} danger={f >= P.hit} /> : <Hud label="KETINGGIAN" value={`${alt.toLocaleString("id-ID")} M`} danger />}
      <Caption caps={CAPS2} />
    </AbsoluteFill>
  );
};

export const FullEpisode: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Sequence durationInFrames={ACT.pilot} name="Kabur dari kapal induk">
      <Act1 />
    </Sequence>
    <Sequence from={ACT.pilot} durationInFrames={ACT.land - ACT.pilot} name="Mengendalikan kapal kecil">
      <Act2 />
    </Sequence>
    <Sequence from={ACT.land} durationInFrames={STRANDED_DURATION} name="Terdampar">
      <StrandedFilm />
    </Sequence>
    <Sequence durationInFrames={ACT.land} name="Suara babak 1-2">
      <Audio src={staticFile("escape.wav")} />
    </Sequence>
  </AbsoluteFill>
);
