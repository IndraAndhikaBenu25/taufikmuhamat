import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import "@fontsource/montserrat/900.css";
import "@fontsource/jetbrains-mono/700.css";
import { drawAlien, drawPerson, PersonPose } from "./toon";
import { Glow, hash1, nebulaTex, planetTex, radialRing, ringTex, Sky, Stars, ToonSprite } from "./fx";

// "Penjelajah Antariksa" v2: a pink sun, reference-style toon characters, cinematic overlays.
export const V2_DURATION = 720; // 24 s at 30 fps
export const SC = { system: 0, fly: 170, cockpit: 280, land: 400, alien: 560, end: 720 } as const;
export const E = {
  shake: 345, touchdown: 440, out: 452, walk: [458, 520] as const, flag: [520, 534] as const,
  alien: 572, hide: [586, 600] as const, wave: 606, title: 668,
} as const;

type Cap = { from: number; to: number; text: string; hi: string; who?: "raka" | "dimas" };
export const CAPS: Cap[] = [
  { from: 14, to: 88, text: "Di galaksi yang jauh...", hi: "jauh..." },
  { from: 90, to: 166, text: "Mataharinya berwarna pink.", hi: "pink." },
  { from: 178, to: 276, text: "Dua penjelajah mencari rumah baru.", hi: "rumah" },
  { from: 288, to: 342, text: "Kita beneran mau mendarat?", hi: "mendarat?", who: "dimas" },
  { from: 344, to: 398, text: "Tenang... pegangan!", hi: "pegangan!", who: "raka" },
  { from: 446, to: 512, text: "Pendaratan berhasil!", hi: "berhasil!" },
  { from: 518, to: 566, text: "Planet baru, ditemukan!", hi: "ditemukan!", who: "raka" },
  { from: 576, to: 640, text: "Eh... ada penghuninya?!", hi: "penghuninya?!", who: "dimas" },
  { from: 644, to: 700, text: "Halo, teman baru!", hi: "teman", who: "raka" },
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const k = (f: number, a: number[], b: number[]) => interpolate(f, a, b, { ...clamp, easing: ease });
const talking = (f: number, who: "raka" | "dimas") => {
  const c = CAPS.find((x) => f >= x.from && f < x.to && x.who === who);
  return c ? Math.abs(Math.sin((f - c.from) * 0.75)) * (f < c.to - 6 ? 1 : 0) : 0;
};
const blink = (f: number, s: number) => (f + s) % 83 < 3;

// the two explorers
const RAKA: PersonPose = { hair: "bowl", suit: true, accent: "#4FB37A" };
const DIMAS: PersonPose = { hair: "peci", suit: true, accent: "#E0524A" };

// ---------- the rocket ----------
const Rocket: React.FC<{ flame: number; frame: number; legs?: boolean }> = ({ flame, frame, legs }) => {
  const flick = 0.85 + 0.15 * Math.sin(frame * 2.3) + 0.08 * Math.sin(frame * 5.1);
  return (
    <group>
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.44, 0.52, 1.9, 48]} />
        <meshStandardMaterial color="#F4F5F8" roughness={0.3} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.95, 0]}>
        <cylinderGeometry args={[0.445, 0.445, 0.14, 48]} />
        <meshStandardMaterial color="#E2468A" roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.6, 0]}>
        <coneGeometry args={[0.44, 1.0, 48]} />
        <meshStandardMaterial color="#E2468A" roughness={0.4} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.45, 0.43]}>
        <circleGeometry args={[0.2, 32]} />
        <meshStandardMaterial color="#7FD2FF" emissive="#4AA8E0" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0, 1.45, 0.425]}>
        <torusGeometry args={[0.22, 0.04, 12, 32]} />
        <meshStandardMaterial color="#9AA3B5" metalness={0.6} roughness={0.3} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[Math.sin((i * Math.PI * 2) / 3) * 0.52, 0.45, Math.cos((i * Math.PI * 2) / 3) * 0.52]} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
          <boxGeometry args={[0.07, 0.75, 0.5]} />
          <meshStandardMaterial color="#E2468A" roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.32, 0.42, 0.22, 32]} />
        <meshStandardMaterial color="#5E6B85" metalness={0.5} roughness={0.4} />
      </mesh>
      {legs
        ? [0, 1, 2].map((i) => {
            const a = (i * Math.PI * 2) / 3 + 1;
            return (
              <mesh key={i} position={[Math.sin(a) * 0.62, 0.15, Math.cos(a) * 0.62]} rotation={[Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4]}>
                <cylinderGeometry args={[0.04, 0.04, 0.6, 8]} />
                <meshStandardMaterial color="#9AA3B5" metalness={0.5} />
              </mesh>
            );
          })
        : null}
      {flame > 0.01 ? (
        <group position={[0, 0.1, 0]} scale={[flame, flame * flick, flame]}>
          <mesh position={[0, -0.6, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.33, 1.2, 24]} />
            <meshBasicMaterial color="#FF6FB0" transparent opacity={0.85} toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.42, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.19, 0.75, 24]} />
            <meshBasicMaterial color="#FFF0F7" toneMapped={false} />
          </mesh>
          <Glow position={[0, -0.6, 0]} size={2.4} color="#FF5FA8" opacity={0.8} />
        </group>
      ) : null}
    </group>
  );
};

// ---------- 1. the solar system with a pink sun ----------
const PLANETS = [
  { r: 0.16, d: 2.0, s: 4.1, t: () => planetTex("merc", { kind: "rocky", base: "#B9B0A8", dark: "#6E6660" }, 1) },
  { r: 0.26, d: 2.75, s: 1.6, t: () => planetTex("ven", { kind: "gas", stops: ["#F1D39A", "#E2B877", "#F5DFB0", "#D9A866"], turb: 0.3 }, 2) },
  { r: 0.28, d: 3.6, s: 1.0, t: () => planetTex("earth", { kind: "earth" }, 3), atmo: "#6FB6FF" },
  { r: 0.2, d: 4.35, s: 0.53, t: () => planetTex("mars", { kind: "rocky", base: "#D2603E", dark: "#7A2E1E" }, 4) },
  { r: 0.66, d: 5.6, s: 0.25, t: () => planetTex("jup", { kind: "gas", stops: ["#E8C9A0", "#C9895A", "#F2DEC0", "#B8734A", "#EFD7B6", "#C98E5E", "#E8C9A0"] }, 5) },
  { r: 0.52, d: 7.0, s: 0.17, t: () => planetTex("sat", { kind: "gas", stops: ["#F0DDB0", "#D8BC84", "#F5E6C4", "#CFAE74"] }, 6), ring: true },
  { r: 0.36, d: 8.1, s: 0.12, t: () => planetTex("ura", { kind: "ice" }, 7) },
  { r: 0.35, d: 9.1, s: 0.09, t: () => planetTex("nep", { kind: "gas", stops: ["#3E66E0", "#5B86F0", "#2F50C8", "#6E95F5"] }, 8) },
];

const SolarSystem: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const sky = nebulaTex("a", ["#06040E", "#4A1240", "#3B2A8A"], 11);
  const satRing = useMemo(() => radialRing(0.52 * 1.35, 0.52 * 2.2), []);
  const r = k(f, [0, 168], [5.2, 21]);
  const az = 0.4 + f * 0.0045;
  const el = k(f, [0, 168], [0.18, 0.6]);
  camera.position.set(Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r);
  camera.lookAt(0, k(f, [0, 168], [0.1, -2.4]), 0);
  const pulse = 1 + 0.04 * Math.sin(f * 0.15);
  return (
    <>
      <Sky map={sky} rotY={f * 0.0008} />
      <Stars seed={3} />
      <ambientLight intensity={0.08} />
      <pointLight position={[0, 0, 0]} intensity={70} decay={1.5} color="#FFB8DC" />
      {/* the pink sun */}
      <mesh rotation={[0, f * 0.01, 0]}>
        <sphereGeometry args={[1, 64, 32]} />
        <meshBasicMaterial map={planetTex("sun", { kind: "gas", stops: ["#FFD1EA", "#FF8FC6", "#FFE3F2", "#FF7AB8", "#FFC4E1"], turb: 0.5 }, 9)} toneMapped={false} />
      </mesh>
      <Glow size={3.4 * pulse} color="#FFC2E2" />
      <Glow size={7 * pulse} color="#FF4FA8" opacity={0.85} />
      <Glow size={16} color="#FF2E93" opacity={0.35} />
      {PLANETS.map((p, i) => {
        const a = 1.3 * i + f * 0.012 * p.s;
        return (
          <group key={i}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[p.d - 0.008, p.d + 0.008, 160]} />
              <meshBasicMaterial color="#FF9ACB" transparent opacity={0.22} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
            <group position={[Math.cos(a) * p.d, 0, Math.sin(a) * p.d]}>
              <mesh rotation={[0.2, f * 0.03, 0]}>
                <sphereGeometry args={[p.r, 48, 32]} />
                <meshStandardMaterial map={p.t()} roughness={0.9} />
              </mesh>
              {p.atmo ? <Glow size={p.r * 3.2} color={p.atmo} opacity={0.5} /> : null}
              {p.ring ? (
                <mesh geometry={satRing} rotation={[Math.PI / 2 - 0.45, 0.2, 0]}>
                  <meshStandardMaterial map={ringTex("sat", "#E9D7A6", "#C9B07A")} transparent side={THREE.DoubleSide} />
                </mesh>
              ) : null}
            </group>
          </group>
        );
      })}
    </>
  );
};

// ---------- 2. the fly-by ----------
const Fly: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const sky = nebulaTex("b", ["#05040C", "#2A0F45", "#7A1E5A"], 23);
  const ringG = useMemo(() => radialRing(6.6, 11), []);
  const t = f - SC.fly;
  camera.position.set(-1.8 + Math.sin(f * 0.05) * 0.1, 0.5 + Math.sin(f * 0.07) * 0.08, 7.2 - t * 0.006);
  camera.lookAt(0.5, 0.5, 0);
  camera.rotation.z += Math.sin(f * 0.04) * 0.02;
  const streaks = Array.from({ length: 70 }).map((_, i) => {
    const sp = 0.25 + hash1(i) * 0.4;
    return { x: 30 - ((t * sp * 2.2 + hash1(i + 7) * 60) % 60), y: (hash1(i + 3) - 0.5) * 16, z: -3 - hash1(i + 5) * 22, len: 0.8 + sp * 3.5 };
  });
  const bob = Math.sin(f * 0.15) * 0.12;
  return (
    <>
      <Sky map={sky} rotY={t * 0.002} />
      <Stars seed={9} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[-6, 3, 4]} intensity={2.6} color="#FFC6E3" />
      <directionalLight position={[5, -2, 2]} intensity={0.8} color="#7FA8FF" />
      <Glow position={[-40, 8, -60]} size={30} color="#FF4FA8" opacity={0.7} />
      <Glow position={[-40, 8, -60]} size={8} color="#FFE0F0" />
      {streaks.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, s.z]}>
          <boxGeometry args={[s.len, 0.025, 0.025]} />
          <meshBasicMaterial color="#F6DDFF" transparent opacity={0.55} toneMapped={false} />
        </mesh>
      ))}
      <group position={[interpolate(f, [SC.fly, SC.cockpit], [18, -20]), 4.2, -20]} rotation={[0.25, f * 0.004, 0.15]}>
        <mesh>
          <sphereGeometry args={[5, 64, 48]} />
          <meshStandardMaterial map={planetTex("purple", { kind: "gas", stops: ["#E8B6EE", "#B57ACB", "#F3D6F5", "#9C5FBE", "#E4BDEB", "#B886D6"] }, 12)} roughness={0.9} />
        </mesh>
        <mesh geometry={ringG} rotation={[Math.PI / 2 - 0.35, 0, 0]}>
          <meshStandardMaterial map={ringTex("purple", "#F0D2F2", "#C99BD8")} transparent side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* exhaust puffs trailing the rocket */}
      {Array.from({ length: 14 }).map((_, i) => {
        const life = ((t + i * 3) % 42) / 42;
        return (
          <mesh key={i} position={[-1.7 - life * 4, 0.4 + bob + (hash1(i) - 0.5) * life * 0.8, (hash1(i + 4) - 0.5) * life]}>
            <sphereGeometry args={[0.15 + life * 0.45, 12, 8]} />
            <meshBasicMaterial color="#FFB3D6" transparent opacity={0.45 * (1 - life)} depthWrite={false} />
          </mesh>
        );
      })}
      <group position={[0, 0.4 + bob, 0]} rotation={[0, 0, -Math.PI / 2 + Math.sin(f * 0.1) * 0.05]}>
        <Rocket flame={1.3} frame={f} />
      </group>
    </>
  );
};

// ---------- 3. the cockpit ----------
const Cockpit: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const sky = nebulaTex("c", ["#05040C", "#1C2C5A", "#5A1E6A"], 31);
  const wall = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-8, -3);
    s.lineTo(8, -3);
    s.lineTo(8, 8);
    s.lineTo(-8, 8);
    s.lineTo(-8, -3);
    const hole = new THREE.Path();
    hole.absarc(0, 3.3, 2.0, 0, Math.PI * 2, true);
    s.holes.push(hole);
    return new THREE.ShapeGeometry(s, 64);
  }, []);
  const shakeAmt = f >= E.shake ? 0.06 * Math.exp(-(f - E.shake) / 25) : 0;
  const sh = Math.sin(f * 2.1) * shakeAmt;
  camera.position.set(sh, 2.35 + Math.cos(f * 1.7) * shakeAmt, k(f, [SC.cockpit, SC.land], [7.4, 6.8]));
  camera.lookAt(0, 2.45, 0);
  const grow = interpolate(f, [SC.cockpit, SC.land], [1.2, 9], { ...clamp, easing: Easing.in(Easing.quad) });
  const dimasTalk = talking(f, "dimas"), rakaTalk = talking(f, "raka");
  return (
    <>
      {/* outside the window */}
      <group position={[0, 3.3, -14]}>
        <Sky map={sky} />
        <Stars seed={41} r={60} />
        <group scale={grow}>
          <mesh rotation={[0.3, f * 0.004, 0]}>
            <sphereGeometry args={[1, 64, 48]} />
            <meshStandardMaterial map={planetTex("new", { kind: "gas", stops: ["#2FB59A", "#6ADBC0", "#2A8F8A", "#8BE8D0", "#239987", "#5ED3B4"], turb: 0.25 }, 14)} emissive="#1E7F70" emissiveIntensity={0.25} />
          </mesh>
          <Glow size={3} color="#5EF0C8" opacity={0.5} />
        </group>
        <Glow position={[-9, 5, -4]} size={9} color="#FF4FA8" opacity={0.8} />
      </group>
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 3.3, -2]} intensity={14} color="#FF9ACB" />
      <pointLight position={[0, 0.8, 2.5]} intensity={6} color="#5FE3FF" />
      {/* hull wall + round window */}
      <mesh geometry={wall} position={[0, 0, -1]}>
        <meshStandardMaterial color="#2A2F4A" roughness={0.7} metalness={0.3} />
      </mesh>
      <mesh position={[0, 3.3, -0.95]}>
        <torusGeometry args={[2.05, 0.18, 16, 96]} />
        <meshStandardMaterial color="#8A93B0" metalness={0.7} roughness={0.3} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 4.2, 3.2, -0.9]}>
          <boxGeometry args={[0.12, 5, 0.1]} />
          <meshStandardMaterial color="#454C6E" metalness={0.4} />
        </mesh>
      ))}
      {/* the two explorers */}
      <ToonSprite
        frame={f}
        position={[-0.85, 0.35, 0]}
        height={3.3}
        shadow={false}
        tint="#E8EEFF"
        glow="rgba(255,120,190,0.85)"
        draw={(c) => drawPerson(c, { ...RAKA, sit: true, brows: f >= E.shake ? "determined" : "neutral", mouth: "smile", talk: rakaTalk, blink: blink(f, 0), lookX: f < E.shake ? 0.7 : 0.2, armR: f >= E.shake ? [0.9, -1.4] : [0.3, -0.6], armL: [0.3, -0.7] }, f)}
      />
      <ToonSprite
        frame={f}
        position={[0.85, 0.35, 0]}
        height={3.3}
        shadow={false}
        tint="#E8EEFF"
        glow="rgba(255,120,190,0.85)"
        draw={(c) => drawPerson(c, { ...DIMAS, sit: true, brows: "worried", mouth: "frown", talk: dimasTalk, blink: blink(f, 30), lookX: -0.6, sweat: f >= E.shake ? 1 : 0.6, bob: f >= E.shake ? Math.abs(Math.sin(f * 0.9)) * 10 : 0, armL: [0.4, -1.2], armR: [0.4, -1.2] }, f)}
      />
      {/* control desk in front (hides the legs) */}
      <mesh position={[0, 0.75, 1.1]} rotation={[-0.35, 0, 0]}>
        <boxGeometry args={[7, 1.8, 0.8]} />
        <meshStandardMaterial color="#353B5C" roughness={0.6} metalness={0.3} />
      </mesh>
      {Array.from({ length: 16 }).map((_, i) => {
        const on = (f + i * 5) % 30 < 20;
        const col = ["#5FE3FF", "#FF6FB0", "#FFD54F", "#69F0AE"][i % 4];
        return (
          <mesh key={i} position={[-3 + (i % 8) * 0.85, 1.05 - Math.floor(i / 8) * 0.28, 1.35 + Math.floor(i / 8) * 0.1]} rotation={[-0.35, 0, 0]}>
            <boxGeometry args={[0.32, 0.12, 0.05]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={on ? 1.6 : 0.2} toneMapped={false} />
          </mesh>
        );
      })}
      {/* red alert light on "pegangan!" */}
      {f >= E.shake && f < SC.land ? <Glow position={[0, 6.2, -0.8]} size={6} color="#FF3B5C" opacity={0.5 + 0.4 * Math.sin(f * 0.5)} /> : null}
    </>
  );
};

// ---------- 4 + 5. the new planet ----------
const NewPlanet: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const sky = nebulaTex("d", ["#0B0620", "#4A1A5E", "#1E3A7A"], 47);
  const ground = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(70, 7);
    const p = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const n = Math.sin(v.x * 0.7) * 0.5 + Math.sin(v.z * 0.9 + 1) * 0.5 + hash1(Math.round(v.x * 4) * 31 + Math.round(v.z * 4)) * 0.6;
      v.multiplyScalar(1 + 0.0035 * n);
      p.setXYZ(i, v.x, v.y, v.z);
      const t = 0.5 + 0.25 * n;
      col.set([0.28 + t * 0.1, 0.18 + t * 0.07, 0.46 + t * 0.12], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const crystals = useMemo(
    () =>
      Array.from({ length: 30 }).map((_, i) => {
        let x = (hash1(i * 5) - 0.5) * 28;
        const z = -2.5 - hash1(i * 5 + 1) * 20;
        if (Math.abs(x) < 3.5 && z > -6) x += 5 * Math.sign(x || 1);
        return { x, z, s: 0.25 + hash1(i * 5 + 2) * 0.8, c: i % 3 ? "#5EF0E0" : "#FF7AD0", rot: hash1(i * 5 + 3) };
      }),
    [],
  );
  const rocks = useMemo(() => Array.from({ length: 16 }).map((_, i) => ({ x: (hash1(i * 9) - 0.5) * 24, z: 2 - hash1(i * 9 + 1) * 18, s: 0.15 + hash1(i * 9 + 2) * 0.45 })), []);
  const ringG = useMemo(() => radialRing(10.5, 17), []);

  const td = E.touchdown;
  const rocketY = interpolate(f, [SC.land, td], [8, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const flame = interpolate(f, [SC.land, td - 4, td + 6], [1.2, 0.9, 0], clamp);
  const dust = f >= td ? (f - td) / 45 : -1;

  // Raka walks out first, Dimas follows (a bit nervous)
  const walking = (a: number, b: number) => f >= a && f < b;
  const rWalk = walking(E.walk[0], E.walk[1]);
  const rx = interpolate(f, [E.out, E.walk[0], E.walk[1]], [2.4, 2.1, -0.7], clamp);
  const rPhase = rWalk ? ((f - E.walk[0]) / 22) * Math.PI * 2 + 0.01 : 0;
  const dStart = E.walk[0] + 14, dEnd = E.walk[1] + 10;
  const dWalk = walking(dStart, dEnd);
  const hideK = interpolate(f, [E.hide[0], E.hide[1]], [0, 1], { ...clamp, easing: ease });
  const dx = interpolate(f, [E.out + 12, dStart, dEnd], [2.4, 2.2, 1.55], clamp) - hideK * 0.8;
  const dz = 0.4 - hideK * 0.6;
  const dPhase = dWalk ? ((f - dStart) / 20) * Math.PI * 2 + 0.01 : 0;
  const hop = (ph: number) => (ph ? Math.abs(Math.sin(ph)) * 55 : 0); // low gravity
  const flagK = f >= E.flag[0] ? interpolate(f, [E.flag[0], E.flag[1]], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) }) : -1;
  const alienRise = interpolate(f, [E.alien, E.alien + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const scared = f >= E.alien + 8;
  const waving = f >= E.wave;

  // camera
  const cx = k(f, [SC.land, td, 470, 530, E.alien, 640, 720], [1.4, 1.6, 1.4, 0.4, -1.2, -1.3, -1.25]);
  const cz = k(f, [SC.land, td, 530, E.alien, E.alien + 20, 720], [14, 10.5, 8.6, 8.6, 11.2, 10.4]);
  const cy = k(f, [SC.land, td, 530], [3.0, 2.4, 2.1]);
  const shake = f >= td && f < td + 14 ? Math.sin(f * 3) * 0.07 * (1 - (f - td) / 14) : 0;
  camera.position.set(cx + shake, cy + shake, cz);
  camera.lookAt(cx * 0.85, 1.85, 0);

  return (
    <>
      <Sky map={sky} rotY={f * 0.0006} />
      <Stars seed={21} n={1400} />
      <fog attach="fog" args={["#3A1E5E", 22, 80]} />
      <hemisphereLight args={["#E6C8FF", "#3A1E5E", 0.7]} />
      <directionalLight position={[-8, 7, 4]} intensity={2.4} color="#FFC6E3" />
      {/* the pink sun low in the sky */}
      <Glow position={[-28, 10, -90]} size={10} color="#FFE3F2" />
      <Glow position={[-28, 10, -90]} size={34} color="#FF4FA8" opacity={0.65} />
      {/* a ringed giant + two moons */}
      <group position={[12, 17, -70]} rotation={[0.35, 0.3, -0.2]}>
        <mesh>
          <sphereGeometry args={[8, 64, 48]} />
          <meshStandardMaterial map={planetTex("giant", { kind: "gas", stops: ["#F29BB8", "#F7C1D2", "#E27FA2", "#F9D3DF", "#D9709A"] }, 15)} roughness={0.9} />
        </mesh>
        <mesh geometry={ringG} rotation={[Math.PI / 2 - 0.3, 0, 0]}>
          <meshStandardMaterial map={ringTex("giant", "#F7D7E4", "#E2A6C0")} transparent side={THREE.DoubleSide} />
        </mesh>
      </group>
      <mesh position={[-14, 20, -80]}>
        <sphereGeometry args={[2, 32, 16]} />
        <meshStandardMaterial map={planetTex("moon1", { kind: "rocky", base: "#DDE3F5", dark: "#8A90A8" }, 16)} />
      </mesh>
      <mesh position={[-6, 15, -85]}>
        <sphereGeometry args={[1.1, 32, 16]} />
        <meshStandardMaterial map={planetTex("moon2", { kind: "rocky", base: "#FFD9A8", dark: "#B08050" }, 17)} />
      </mesh>
      {/* ground */}
      <mesh geometry={ground} position={[0, -70, 0]}>
        <meshStandardMaterial vertexColors flatShading roughness={1} />
      </mesh>
      {crystals.map((c, i) => (
        <group key={i} position={[c.x, c.s * 0.7, c.z]} rotation={[0, c.rot * 3, (c.rot - 0.5) * 0.4]}>
          <mesh scale={[0.6, 1.7, 0.6]}>
            <octahedronGeometry args={[c.s, 0]} />
            <meshStandardMaterial color={c.c} emissive={c.c} emissiveIntensity={0.6} flatShading roughness={0.2} metalness={0.1} />
          </mesh>
          <Glow size={c.s * 4} color={c.c} opacity={0.35 + 0.15 * Math.sin(f * 0.1 + i)} />
        </group>
      ))}
      {rocks.map((r, i) => (
        <mesh key={i} position={[r.x, r.s * 0.3, r.z]}>
          <dodecahedronGeometry args={[r.s, 0]} />
          <meshStandardMaterial color="#4A3580" flatShading />
        </mesh>
      ))}
      {/* floating sparkles */}
      {Array.from({ length: 24 }).map((_, i) => (
        <Glow key={i} position={[(hash1(i * 3) - 0.5) * 14, 0.5 + ((f * 0.01 + hash1(i * 3 + 1) * 6) % 6), -1 - hash1(i * 3 + 2) * 10]} size={0.25} color={i % 2 ? "#FFB3E0" : "#9FFFF0"} opacity={0.8} />
      ))}
      {/* the alien's rock */}
      <mesh position={[-3.3, 0.45, -2.2]} scale={[1.7, 1.0, 1.1]}>
        <dodecahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial color="#563E92" flatShading />
      </mesh>
      {f >= E.alien ? (
        <group position={[-3.3, 0.1 + alienRise * 0.8, -2.45]}>
          <ToonSprite
            frame={f}
            position={[0, 0, 0]}
            height={2.5}
            shadow={false}
            glow="rgba(140,255,160,0.9)"
            draw={(c) => drawAlien(c, { blink: blink(f, 12), lookX: 0.8, wave: waving ? 1 : 0.2, mouth: waving ? "grin" : "smile", squash: f < E.alien + 16 ? Math.sin(((f - E.alien) / 16) * Math.PI) : 0 }, f)}
          />
        </group>
      ) : null}

      {/* rocket */}
      <group position={[2.9, rocketY, -1.6]}>
        <Rocket flame={flame} frame={f} legs />
      </group>
      {dust >= 0 && dust < 1
        ? Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return (
              <mesh key={i} position={[2.9 + Math.cos(a) * (0.6 + dust * 2.4), 0.2 + dust * 0.35, -1.6 + Math.sin(a) * (0.6 + dust * 1.3)]}>
                <sphereGeometry args={[0.2 + dust * 0.4, 12, 8]} />
                <meshBasicMaterial color="#D8C6F5" transparent opacity={0.55 * (1 - dust)} depthWrite={false} />
              </mesh>
            );
          })
        : null}

      {/* the flag (3D), planted by Raka */}
      {flagK >= 0 ? (
        <group position={[-1.45, 1.0 - flagK * 1.0, 0.5]}>
          <mesh position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 2.2, 8]} />
            <meshStandardMaterial color="#E5E8EE" metalness={0.6} roughness={0.3} />
          </mesh>
          {[0, 1].map((row) => (
            <mesh key={row} position={[0.42, 2.05 - row * 0.25, 0]} rotation={[0, Math.sin(f * 0.15 + row) * 0.2, 0]}>
              <planeGeometry args={[0.8, 0.25, 8, 1]} />
              <meshStandardMaterial color={row ? "#FFFFFF" : "#E23B3B"} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      ) : null}

      {/* the explorers */}
      {f >= E.out + 12 ? (
        <ToonSprite
          frame={f}
          position={[dx, 0, dz]}
          height={2.9}
          tint="#F2E8FF"
          glow="rgba(255,130,200,0.85)"
          draw={(c) =>
            drawPerson(c, {
              ...DIMAS, helmet: true,
              walk: dPhase, bob: hop(dPhase) + (scared && f < E.hide[0] ? 30 : 0),
              brows: scared ? (waving ? "worried" : "surprised") : "worried",
              mouth: scared ? "o" : "flat", talk: talking(f, "dimas"), blink: blink(f, 30),
              lookX: scared ? -1 : -0.5, sweat: scared ? 1 : 0.4,
              armL: scared ? [2.2, 0.6] : undefined, armR: scared ? [2.2, 0.6] : undefined,
            }, f)
          }
        />
      ) : null}
      {f >= E.out ? (
        <ToonSprite
          frame={f}
          position={[rx, 0, 0.9]}
          height={2.9}
          tint="#F2E8FF"
          glow="rgba(255,130,200,0.85)"
          draw={(c) =>
            drawPerson(c, {
              ...RAKA, helmet: true,
              walk: rPhase, bob: hop(rPhase),
              brows: scared && !waving ? "surprised" : "happy",
              mouth: waving ? "grin" : "smile", talk: talking(f, "raka"), blink: blink(f, 0),
              lookX: f >= E.alien ? -1 : f < E.walk[1] ? -0.6 : 0.3,
              armL: flagK >= 0 && flagK < 1 ? [0.9, -0.4] : undefined,
              armR: waving ? [2.6 + Math.sin(f * 0.5) * 0.3, 0.3] : f >= E.flag[1] && f < E.alien ? [2.3, 0.2] : undefined,
            }, f)
          }
        />
      ) : null}
    </>
  );
};

const World: React.FC = () => {
  const f = useCurrentFrame();
  if (f < SC.fly) return <SolarSystem f={f} />;
  if (f < SC.cockpit) return <Fly f={f} />;
  if (f < SC.land) return <Cockpit f={f} />;
  return <NewPlanet f={f} />;
};

// ---------- overlays ----------
const EpisodeCard: React.FC = () => {
  const f = useCurrentFrame();
  const inK = interpolate(f, [6, 20], [0, 1], { ...clamp, easing: ease });
  const mins = 6 * 60 + 12 + Math.floor(f / 18);
  const hh = String(Math.floor(mins / 60) % 24).padStart(2, "0"), mm = String(mins % 60).padStart(2, "0");
  const fade = interpolate(f, [E.title - 6, E.title + 6], [1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute", left: 70, top: 300, opacity: inK * fade, translate: `${(1 - inK) * -40}px 0`,
        background: "rgba(18,14,26,0.72)", borderLeft: "8px solid #E23B4F", borderRadius: 14, padding: "22px 34px 24px 30px",
        fontFamily: "'JetBrains Mono', monospace", boxShadow: "0 10px 40px rgba(0,0,0,0.35)",
      }}
    >
      <div style={{ color: "#FF5A6E", fontSize: 34, letterSpacing: 3, display: "flex", alignItems: "center", gap: 14 }}>
        <span style={{ width: 16, height: 16, borderRadius: 8, background: "#FF5A6E", opacity: f % 30 < 18 ? 1 : 0.25 }} />
        HARI PERTAMA
      </div>
      <div style={{ color: "#FFFFFF", fontSize: 104, lineHeight: 1.05, margin: "6px 0 8px" }}>{`${hh}:${mm}`}</div>
      <div style={{ color: "#F1ECF4", fontSize: 32, letterSpacing: 3 }}>PENJELAJAH ANTARIKSA - EPISODE 1</div>
    </div>
  );
};

// big, bold, 2 words at a time, one word in lime (like the reference)
const BigCaption: React.FC = () => {
  const f = useCurrentFrame();
  const cap = CAPS.find((c) => f >= c.from && f < c.to);
  if (!cap) return null;
  const words = cap.text.split(" ");
  const chunks: string[][] = [];
  for (let i = 0; i < words.length; i += 2) chunks.push(words.slice(i, i + 2));
  const per = (cap.to - cap.from) / chunks.length;
  const ci = Math.min(chunks.length - 1, Math.floor((f - cap.from) / per));
  const t0 = cap.from + ci * per;
  const s = interpolate(f, [t0, t0 + 5], [0.7, 1], { ...clamp, easing: Easing.bezier(0.34, 1.7, 0.64, 1) });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 1090 }}>
      <div style={{ display: "flex", gap: 26, scale: String(s), flexWrap: "wrap", justifyContent: "center", maxWidth: 960 }}>
        {chunks[ci].map((w, i) => {
          const hi = cap.hi.split(" ").includes(w);
          return (
            <span
              key={i}
              style={{
                fontFamily: "Montserrat, sans-serif", fontWeight: 900, fontSize: 104, textTransform: "uppercase", letterSpacing: 1,
                color: hi ? "#C8F53A" : "#FFFFFF", WebkitTextStroke: "14px #1A1418", paintOrder: "stroke fill",
                textShadow: "0 8px 0 #1A1418, 0 0 30px rgba(0,0,0,0.5)",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const EndTitle: React.FC = () => {
  const f = useCurrentFrame();
  if (f < E.title) return null;
  const a = interpolate(f, [E.title, E.title + 14], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 560, background: `rgba(10,6,20,${0.35 * a})` }}>
      <div style={{ opacity: a, scale: String(0.9 + 0.1 * a), textAlign: "center", fontFamily: "Montserrat, sans-serif", fontWeight: 900 }}>
        <div style={{ fontSize: 60, color: "#FFB3DA", letterSpacing: 10 }}>PENJELAJAH</div>
        <div style={{ fontSize: 120, color: "#FFFFFF", letterSpacing: 4, WebkitTextStroke: "12px #1A1418", paintOrder: "stroke fill", lineHeight: 1 }}>ANTARIKSA</div>
        <div style={{ marginTop: 24, display: "inline-block", fontFamily: "'JetBrains Mono', monospace", fontSize: 38, color: "#1A1418", background: "#C8F53A", padding: "8px 26px", borderRadius: 10 }}>
          BERSAMBUNG...
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const SpaceV2: React.FC = () => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const dip = interpolate(f, [SC.fly - 8, SC.fly, SC.fly + 8], [0, 1, 0], clamp) + interpolate(f, [SC.cockpit - 6, SC.cockpit, SC.cockpit + 6], [0, 1, 0], clamp);
  const flash = interpolate(f, [SC.land - 8, SC.land, SC.land + 16], [0, 1, 0], clamp);
  const fadeIn = interpolate(f, [0, 12], [1, 0], clamp);
  const fadeOut = interpolate(f, [V2_DURATION - 14, V2_DURATION], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "#05040C" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: 48, position: [0, 3, 12], near: 0.1, far: 600 }}>
        <World />
      </ThreeCanvas>
      {/* cinematic grade: vignette + a soft pink light leak */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(8,4,16,0.65) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(160deg, rgba(255,90,170,0.10) 0%, rgba(0,0,0,0) 40%)", mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: Math.min(1, dip + fadeIn + fadeOut) }} />
      <AbsoluteFill style={{ backgroundColor: "#FFF0F7", opacity: flash }} />
      <EpisodeCard />
      <EndTitle />
      <BigCaption />
      <Audio src={staticFile("space2.wav")} />
    </AbsoluteFill>
  );
};
