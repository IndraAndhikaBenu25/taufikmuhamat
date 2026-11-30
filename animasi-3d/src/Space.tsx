import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Character } from "./Character";
import { Caption } from "./Composition";
import type { Line } from "./timeline";

// "Penjelajah Antariksa": the solar system -> a rocket trip -> landing on a new planet.
export const SPACE_DURATION = 600; // 20 s at 30 fps
export const SP = { system: [0, 180], travel: [180, 330], land: [330, 600] } as const;
export const EV = { cutBehind: 300, touchdown: 375, walk: [392, 452], flag: [456, 470], wave: [474, 540], alien: 545 } as const;

export const SPACE_LINES: Line[] = [
  { from: 12, to: 172, who: "none", text: "Tata surya kita punya 8 planet...", hi: "8 planet..." },
  { from: 190, to: 322, who: "none", text: "Tapi ada yang nekat cari planet baru!", hi: "planet baru!" },
  { from: 340, to: 432, who: "none", text: "Mendarat... pelan-pelan.", hi: "pelan-pelan." },
  { from: 442, to: 538, who: "none", text: "Planet baru, ditemukan!", hi: "ditemukan!" },
  { from: 546, to: 600, who: "none", text: "Eh... ternyata ada penghuninya?", hi: "penghuninya?" },
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const bands = (cols: string[]) =>
  canvasTex(8, 256, (c) => {
    cols.forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(0, (i * 256) / cols.length, 8, 256 / cols.length + 1);
    });
  });

// ---------- shared pieces ----------
const Stars: React.FC<{ n?: number; r?: number; seed?: number; size?: number }> = ({ n = 1500, r = 120, seed = 1, size = 0.5 }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = hash(i * 3 + seed) * 2 - 1, th = hash(i * 3 + 1 + seed) * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const rr = r * (0.8 + 0.2 * hash(i * 3 + 2 + seed));
      pos.set([Math.cos(th) * s * rr, u * rr, Math.sin(th) * s * rr], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [n, r, seed]);
  return (
    <points geometry={geo}>
      <pointsMaterial color="#FFFFFF" size={size} sizeAttenuation={false} toneMapped={false} />
    </points>
  );
};

const Rocket: React.FC<{ flame: number; frame: number; legs?: boolean }> = ({ flame, frame, legs }) => {
  const flick = 0.85 + 0.15 * Math.sin(frame * 2.3) + 0.08 * Math.sin(frame * 5.1);
  return (
    <group>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.5, 1.8, 32]} />
        <meshStandardMaterial color="#F4F5F8" roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.55, 0]} castShadow>
        <coneGeometry args={[0.42, 0.9, 32]} />
        <meshStandardMaterial color="#E2463A" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.55, 0.4]}>
        <circleGeometry args={[0.2, 32]} />
        <meshStandardMaterial color="#6FC3FF" emissive="#3A8FD0" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0, 1.55, 0.395]}>
        <ringGeometry args={[0.2, 0.26, 32]} />
        <meshStandardMaterial color="#9AA3B5" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[Math.sin((i * Math.PI * 2) / 3) * 0.5, 0.45, Math.cos((i * Math.PI * 2) / 3) * 0.5]} rotation={[0, (i * Math.PI * 2) / 3, 0]} castShadow>
          <boxGeometry args={[0.06, 0.7, 0.45]} />
          <meshStandardMaterial color="#E2463A" />
        </mesh>
      ))}
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.32, 0.4, 0.2, 24]} />
        <meshStandardMaterial color="#5E6B85" />
      </mesh>
      {legs
        ? [0, 1, 2].map((i) => (
            <mesh key={i} position={[Math.sin((i * Math.PI * 2) / 3 + 1) * 0.62, 0.15, Math.cos((i * Math.PI * 2) / 3 + 1) * 0.62]} rotation={[Math.cos((i * Math.PI * 2) / 3 + 1) * 0.4, 0, -Math.sin((i * Math.PI * 2) / 3 + 1) * 0.4]}>
              <cylinderGeometry args={[0.04, 0.04, 0.6, 8]} />
              <meshStandardMaterial color="#9AA3B5" />
            </mesh>
          ))
        : null}
      {flame > 0.01 ? (
        <group position={[0, 0.1, 0]} scale={[flame, flame * flick, flame]}>
          <mesh position={[0, -0.55, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.32, 1.1, 24]} />
            <meshBasicMaterial color="#FF8A2B" transparent opacity={0.9} toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.38, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.18, 0.7, 24]} />
            <meshBasicMaterial color="#FFF1A8" toneMapped={false} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};

const Planet: React.FC<{ r: number; color?: string; map?: THREE.Texture; ring?: string; ringTilt?: number; emissive?: string }> = ({ r, color = "#fff", map, ring, ringTilt = 0.5, emissive }) => (
  <group>
    <mesh>
      <sphereGeometry args={[r, 48, 32]} />
      <meshStandardMaterial color={color} map={map ?? null} roughness={0.85} emissive={emissive ?? "#000"} emissiveIntensity={emissive ? 0.25 : 0} />
    </mesh>
    {ring ? (
      <mesh rotation={[Math.PI / 2 - ringTilt, 0.2, 0]}>
        <ringGeometry args={[r * 1.35, r * 2.1, 64]} />
        <meshStandardMaterial color={ring} side={THREE.DoubleSide} transparent opacity={0.85} />
      </mesh>
    ) : null}
  </group>
);

const Glow: React.FC<{ r: number; color: string; layers?: number; strength?: number }> = ({ r, color, layers = 4, strength = 0.18 }) => (
  <>
    {Array.from({ length: layers }).map((_, i) => (
      <mesh key={i} scale={1 + (i + 1) * 0.28}>
        <sphereGeometry args={[r, 32, 16]} />
        <meshBasicMaterial color={color} transparent opacity={strength / (i + 1)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    ))}
  </>
);

// ---------- scene 1: the solar system ----------
const PLANETS = [
  { r: 0.14, d: 1.9, c: "#B8B2A8", s: 4.1 },
  { r: 0.24, d: 2.6, c: "#E8C27A", s: 1.6 },
  { r: 0.26, d: 3.4, c: "#3E7FD9", s: 1.0, earth: true },
  { r: 0.19, d: 4.15, c: "#D2553A", s: 0.53 },
  { r: 0.62, d: 5.4, c: "#D9A066", s: 0.25, bands: ["#D9A066", "#F0D2A4", "#B9784A", "#EFD9B4", "#C98A56", "#F3E0C0", "#B9784A"] },
  { r: 0.5, d: 6.8, c: "#E3C88A", s: 0.17, ring: "#E9D7A6" },
  { r: 0.34, d: 7.9, c: "#8FD9E0", s: 0.12 },
  { r: 0.33, d: 8.9, c: "#3E5BD9", s: 0.09 },
];

const SolarSystem: React.FC<{ frame: number }> = ({ frame }) => {
  const jup = useMemo(() => bands(PLANETS[4].bands!), []);
  const { camera } = useThree();
  const r = interpolate(frame, [0, 170], [6.5, 21], { ...clamp, easing: ease });
  const az = 0.5 + frame * 0.004;
  const elev = interpolate(frame, [0, 170], [0.25, 0.62], { ...clamp, easing: ease });
  camera.position.set(Math.sin(az) * Math.cos(elev) * r, Math.sin(elev) * r, Math.cos(az) * Math.cos(elev) * r);
  camera.lookAt(0, interpolate(frame, [0, 170], [0, -2.2], clamp), 0);
  return (
    <>
      <color attach="background" args={["#05060F"]} />
      <Stars />
      <ambientLight intensity={0.12} />
      <pointLight position={[0, 0, 0]} intensity={60} decay={1.6} color="#FFF2D6" />
      <mesh>
        <sphereGeometry args={[1.0, 48, 32]} />
        <meshBasicMaterial color="#FFC23D" toneMapped={false} />
      </mesh>
      <Glow r={1.0} color="#FF9A2B" layers={4} strength={0.22} />
      {PLANETS.map((p, i) => {
        const a = 1.3 * i + frame * 0.012 * p.s;
        return (
          <group key={i}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[p.d - 0.012, p.d + 0.012, 128]} />
              <meshBasicMaterial color="#8A93B8" transparent opacity={0.35} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
            <group position={[Math.cos(a) * p.d, 0, Math.sin(a) * p.d]} rotation={[0, frame * 0.02, 0]}>
              <Planet r={p.r} color={p.bands ? "#fff" : p.c} map={p.bands ? jup : undefined} ring={p.ring} />
              {p.earth ? <Glow r={p.r} color="#6FB6FF" layers={2} strength={0.25} /> : null}
            </group>
          </group>
        );
      })}
    </>
  );
};

// ---------- scene 2: the trip ----------
const Travel: React.FC<{ frame: number }> = ({ frame }) => {
  const { camera } = useThree();
  const ringed = useMemo(() => bands(["#E2B3E8", "#C98ED6", "#F0D2F2", "#B57ACB", "#E6BDEE"]), []);
  const newWorld = useMemo(() => bands(["#2FB59A", "#5ED3B4", "#2A8F8A", "#6ADBC0", "#239987", "#7BE3C8"]), []);
  const behind = frame >= EV.cutBehind;
  const f = frame - SP.travel[0];
  // streaking stars
  const streaks = Array.from({ length: 60 }).map((_, i) => {
    const speed = 0.25 + hash(i) * 0.35;
    const x = 30 - ((f * speed * 2 + hash(i + 7) * 60) % 60);
    return { x, y: (hash(i + 3) - 0.5) * 16, z: -4 - hash(i + 5) * 20, len: 0.8 + speed * 3 };
  });
  if (!behind) {
    camera.position.set(-1.6, 0.6, 7);
    camera.lookAt(0.4, 0.4, 0);
  } else {
    const k = (frame - EV.cutBehind) / 30;
    camera.position.set(0.6, 1.2, 5.2 - k * 0.6);
    camera.lookAt(0, 0.2, -20);
  }
  const bob = Math.sin(frame * 0.15) * 0.12;
  const grow = interpolate(frame, [EV.cutBehind, SP.travel[1]], [3, 22], { ...clamp, easing: Easing.in(Easing.quad) });
  return (
    <>
      <color attach="background" args={["#070818"]} />
      <Stars seed={9} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 5, 6]} intensity={2.4} color="#FFF0DA" />
      {!behind ? (
        <>
          {streaks.map((s, i) => (
            <mesh key={i} position={[s.x, s.y, s.z]}>
              <boxGeometry args={[s.len, 0.03, 0.03]} />
              <meshBasicMaterial color="#CFE3FF" transparent opacity={0.6} toneMapped={false} />
            </mesh>
          ))}
          <group position={[interpolate(frame, [180, 300], [16, -22]), 3.5, -18]} rotation={[0.2, 0, 0.15]}>
            <Planet r={5} map={ringed} ring="#E7C9EF" ringTilt={0.35} />
          </group>
          <group position={[0, 0.4 + bob, 0]} rotation={[0, 0, -Math.PI / 2 + Math.sin(frame * 0.1) * 0.05]}>
            <Rocket flame={1.2} frame={frame} />
          </group>
        </>
      ) : (
        <>
          <group position={[0, 0, -60]} scale={grow / 3}>
            <Planet r={3} map={newWorld} ring="#BDF3E4" ringTilt={0.25} emissive="#1E7F70" />
            <Glow r={3} color="#5EF0C8" layers={2} strength={0.18} />
          </group>
          <group position={[0.6, -0.7 + bob * 0.5, 0.4]} rotation={[-Math.PI / 2 - 0.12, 0, 0]} scale={0.7}>
            <Rocket flame={1.3} frame={frame} />
          </group>
        </>
      )}
    </>
  );
};

// ---------- scene 3: the new planet ----------
const Alien: React.FC<{ frame: number; rise: number }> = ({ frame, rise }) => {
  const INK = "#1E2A1E";
  const wave = Math.sin(frame * 0.5) * 0.5;
  return (
    <group position={[0, -1.1 + rise * 1.1, 0]}>
      <mesh position={[0, 0.55, 0]}>
        <circleGeometry args={[0.5, 40]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.55, 0.005]}>
        <circleGeometry args={[0.45, 40]} />
        <meshBasicMaterial color="#7EE06A" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.62, 0.01]}>
        <circleGeometry args={[0.17, 32]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>
      <mesh position={[0.03 * Math.sin(frame * 0.2), 0.6, 0.015]}>
        <circleGeometry args={[0.09, 24]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.38, 0.012]} scale={[1, 0.6, 1]}>
        <circleGeometry args={[0.1, 24, Math.PI, Math.PI]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.2, 0.95, -0.002]} rotation={[0, 0, -s * 0.35]}>
          <mesh position={[0, 0.17, 0]}>
            <boxGeometry args={[0.035, 0.34, 0.01]} />
            <meshBasicMaterial color={INK} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.36, 0.003]}>
            <circleGeometry args={[0.07, 16]} />
            <meshBasicMaterial color="#F2E05A" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <group position={[0.45, 0.45, 0.01]} rotation={[0, 0, 0.9 + wave]}>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[0.05, 0.4, 0.01]} />
          <meshBasicMaterial color={INK} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

const NewPlanet: React.FC<{ frame: number }> = ({ frame }) => {
  const { camera } = useThree();
  const pink = useMemo(() => bands(["#F29BB8", "#F7C1D2", "#E27FA2", "#F9D3DF"]), []);
  const ground = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(60, 6);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const n = 1 + 0.004 * (Math.sin(v.x * 0.9) + Math.sin(v.z * 1.3 + 1) + hash(Math.round(v.x * 10) + Math.round(v.z * 7)));
      v.multiplyScalar(n);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const crystals = useMemo(
    () =>
      Array.from({ length: 26 }).map((_, i) => {
        const x = (hash(i * 5) - 0.5) * 26;
        const z = -2 - hash(i * 5 + 1) * 18;
        return { x: Math.abs(x) < 2.2 && z > -5 ? x + 4.5 * Math.sign(x || 1) : x, z, s: 0.25 + hash(i * 5 + 2) * 0.7, c: i % 3 ? "#5EF0E0" : "#F07AD8", rot: hash(i * 5 + 3) };
      }),
    [],
  );
  const rocks = useMemo(() => Array.from({ length: 14 }).map((_, i) => ({ x: (hash(i * 9) - 0.5) * 22, z: 1 - hash(i * 9 + 1) * 16, s: 0.15 + hash(i * 9 + 2) * 0.45 })), []);

  const td = EV.touchdown;
  const rocketY = interpolate(frame, [SP.land[0], td], [7, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const flame = interpolate(frame, [SP.land[0], td - 4, td + 6], [1.1, 0.8, 0], clamp);
  const dust = frame >= td ? (frame - td) / 40 : -1;

  const walking = frame >= EV.walk[0] && frame < EV.walk[1];
  const ax = interpolate(frame, [EV.walk[0] - 10, EV.walk[0], EV.walk[1]], [1.85, 1.6, 0.35], clamp);
  const az = interpolate(frame, [EV.walk[0] - 10, EV.walk[0]], [-0.5, 0.6], clamp);
  const visible = frame >= EV.walk[0] - 10;
  const phase = walking ? ((frame - EV.walk[0]) / 22) * Math.PI * 2 + 0.001 : 0;
  const hop = walking ? Math.abs(Math.sin(phase)) * 0.28 : 0; // low gravity!
  const flag = frame >= EV.flag[0] ? interpolate(frame, [EV.flag[0], EV.flag[1]], [0.02, 1], { ...clamp, easing: Easing.in(Easing.quad) }) : 0;
  const waveArm = interpolate(frame, [EV.wave[0], EV.wave[0] + 8, EV.wave[1] - 8, EV.wave[1]], [0, 2.3, 2.3, 0], clamp) + (frame > EV.wave[0] + 8 && frame < EV.wave[1] - 8 ? Math.sin(frame * 0.5) * 0.35 : 0);
  const alienRise = interpolate(frame, [EV.alien, EV.alien + 12], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const surprised = frame >= EV.alien + 10;

  // camera: watch the landing wide, then follow the astronaut
  const cx = interpolate(frame, [330, td, 400, 452, 545, 600], [1.2, 1.4, 1.0, 0.2, -0.4, -0.5], { ...clamp, easing: ease });
  const cz = interpolate(frame, [330, td, 452, 600], [13, 10.5, 8.2, 7.4], { ...clamp, easing: ease });
  const cy = interpolate(frame, [330, td, 452], [2.6, 2.2, 1.9], { ...clamp, easing: ease });
  const shake = frame >= td && frame < td + 12 ? Math.sin(frame * 3) * 0.06 * (1 - (frame - td) / 12) : 0;
  camera.position.set(cx + shake, cy + shake, cz);
  camera.lookAt(cx * 0.9, 2.6, 0);

  return (
    <>
      <color attach="background" args={["#140A2E"]} />
      <fog attach="fog" args={["#2A1650", 18, 70]} />
      <Stars seed={21} n={1200} />
      <hemisphereLight args={["#B9A6FF", "#3A1E5E", 1.1]} />
      <directionalLight position={[-6, 8, 5]} intensity={2.2} color="#FFE3F0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
      {/* the sky: a huge ringed planet and two moons */}
      <group position={[-9, 14, -45]} rotation={[0.3, 0, 0.25]}>
        <Planet r={8} map={pink} ring="#F7D7E4" ringTilt={0.3} />
      </group>
      <mesh position={[10, 16, -50]}>
        <sphereGeometry args={[1.6, 32, 16]} />
        <meshBasicMaterial color="#DDE8FF" toneMapped={false} />
      </mesh>
      <mesh position={[14, 11, -55]}>
        <sphereGeometry args={[0.9, 32, 16]} />
        <meshBasicMaterial color="#FFD9A8" toneMapped={false} />
      </mesh>
      {/* the ground */}
      <mesh geometry={ground} position={[0, -60, 0]} receiveShadow>
        <meshStandardMaterial color="#6B4FA8" flatShading roughness={1} />
      </mesh>
      {crystals.map((c, i) => (
        <group key={i} position={[c.x, c.s * 0.6, c.z]} rotation={[0, c.rot * 3, (c.rot - 0.5) * 0.4]}>
          <mesh scale={[0.6, 1.6, 0.6]} castShadow>
            <octahedronGeometry args={[c.s, 0]} />
            <meshStandardMaterial color={c.c} emissive={c.c} emissiveIntensity={0.45} flatShading roughness={0.3} />
          </mesh>
        </group>
      ))}
      {rocks.map((r, i) => (
        <mesh key={i} position={[r.x, r.s * 0.3, r.z]} castShadow receiveShadow>
          <dodecahedronGeometry args={[r.s, 0]} />
          <meshStandardMaterial color="#4A3580" flatShading />
        </mesh>
      ))}
      {/* the rock the alien hides behind */}
      <mesh position={[-2.2, 0.45, -4.2]} scale={[1.8, 1.1, 1.1]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial color="#563E92" flatShading />
      </mesh>
      {frame >= EV.alien ? (
        <group position={[-2.2, 0.85, -4.4]} scale={1.4}>
          <Alien frame={frame} rise={alienRise} />
        </group>
      ) : null}

      {/* rocket coming down, then parked */}
      <group position={[2.4, rocketY, -1.4]}>
        <Rocket flame={flame} frame={frame} legs />
      </group>
      {dust >= 0 && dust < 1
        ? Array.from({ length: 10 }).map((_, i) => {
            const a = (i / 10) * Math.PI * 2;
            return (
              <mesh key={i} position={[2.4 + Math.cos(a) * (0.6 + dust * 2.2), 0.2 + dust * 0.3, -1.4 + Math.sin(a) * (0.6 + dust * 1.2)]}>
                <sphereGeometry args={[0.18 + dust * 0.35, 12, 8]} />
                <meshBasicMaterial color="#C9B6F2" transparent opacity={0.55 * (1 - dust)} depthWrite={false} />
              </mesh>
            );
          })
        : null}

      {visible ? (
        <Character
          position={[ax, 0, az]}
          outfit="space"
          hat="helmet"
          walk={phase}
          bob={hop}
          blink={frame % 90 < 4}
          lookX={surprised ? -1 : frame < EV.walk[1] ? -0.6 : 0.4}
          armL={walking ? Math.sin(phase) * 0.4 : flag > 0 ? 0.5 : 0}
          armR={walking ? -Math.sin(phase) * 0.4 : waveArm}
          flag={flag}
          mood={surprised ? "smirk" : frame >= EV.flag[1] ? "laugh" : "smile"}
          talk={surprised ? 1 : 0}
        />
      ) : null}
    </>
  );
};

const World: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < SP.system[1]) return <SolarSystem frame={frame} />;
  if (frame < SP.travel[1]) return <Travel frame={frame} />;
  return <NewPlanet frame={frame} />;
};

export const SpaceFilm: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  // dip to black between the first two scenes, a white flash into the landing
  const dip = interpolate(frame, [170, 180, 190], [0, 1, 0], clamp);
  const flash = interpolate(frame, [322, 330, 345], [0, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "#05060F" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 50, position: [0, 3, 12], near: 0.1, far: 400 }}>
        <World />
      </ThreeCanvas>
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: dip }} />
      <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: flash }} />
      <Caption lines={SPACE_LINES} top={1380} />
      <Audio src={staticFile("space.wav")} />
    </AbsoluteFill>
  );
};
