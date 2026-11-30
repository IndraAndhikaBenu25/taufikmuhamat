import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Character } from "./Character";
import { skyTexture, signTexture, stoneTexture, woodTexture } from "./textures";
import { LINES, WALK, STEP_EVERY } from "./timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);

const Box: React.FC<{ p: [number, number, number]; s: [number, number, number]; color?: string; map?: THREE.Texture; r?: [number, number, number] }> = ({ p, s, color = "#fff", map, r }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={color} map={map ?? null} roughness={0.9} />
  </mesh>
);

// camera: dolly in, drift to whoever speaks, pull back at the end
const CameraRig: React.FC<{ frame: number }> = ({ frame }) => {
  const { camera } = useThree();
  const k = (pts: number[], vals: number[]) => interpolate(frame, pts, vals, { ...clamp, easing: ease });
  const x = k([0, 120, 135, 205, 215, 290, 300, 372, 382, 450], [-1.4, -0.5, -0.35, -0.35, 0.45, 0.45, -0.3, -0.3, 0.2, 0.2]);
  const z = k([0, 120, 372, 382, 450], [10.0, 7.8, 7.3, 8.4, 9.8]);
  const y = k([0, 120, 372, 450], [2.0, 1.7, 1.65, 2.1]);
  camera.position.set(x, y, z);
  camera.lookAt(x * 0.8, frame < 372 ? 2.35 : interpolate(frame, [372, 450], [2.35, 2.6], clamp), 0);
  return null;
};

const Bunting: React.FC<{ y: number; z: number; x0: number; x1: number; frame: number }> = ({ y, z, x0, x1, frame }) => {
  const colors = ["#F2C84B", "#4FA3E0", "#E85D4A", "#6CC070", "#FFFFFF"];
  const n = 12;
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const u = i / (n - 1);
        const x = x0 + (x1 - x0) * u;
        const sag = Math.sin(u * Math.PI) * 0.35;
        const sway = Math.sin(frame * 0.08 + i) * 0.08;
        return (
          <mesh key={i} position={[x, y - sag - 0.17, z]} rotation={[sway, 0, Math.PI]}>
            <coneGeometry args={[0.17, 0.34, 3]} />
            <meshStandardMaterial color={colors[i % colors.length]} flatShading />
          </mesh>
        );
      })}
    </group>
  );
};

const Fence: React.FC<{ x0: number; x1: number; z: number }> = ({ x0, x1, z }) => {
  const wood = useMemo(() => woodTexture("#9A6A44"), []);
  const posts: number[] = [];
  for (let x = x0; x <= x1 + 1e-6; x += 0.8) posts.push(x);
  return (
    <group>
      {posts.map((x) => (
        <Box key={x} p={[x, 0.5, z]} s={[0.12, 1.0, 0.12]} map={wood} />
      ))}
      <Box p={[(x0 + x1) / 2, 0.78, z + 0.07]} s={[x1 - x0, 0.1, 0.05]} map={wood} />
      <Box p={[(x0 + x1) / 2, 0.42, z + 0.07]} s={[x1 - x0, 0.1, 0.05]} map={wood} />
    </group>
  );
};

export const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const tex = useMemo(
    () => ({
      sky: skyTexture(),
      wall: woodTexture("#7A4A2C", 4, 1),
      table: woodTexture("#8B5A36"),
      stone: stoneTexture(),
      sign: signTexture("WARUNG KOPI"),
    }),
    [],
  );

  const line = LINES.find((l) => frame >= l.from && frame < l.to);
  const talking = (who: "A" | "B") => (line && (line.who === who || line.who === "both") ? Math.abs(Math.sin(frame * 0.9)) : 0);
  const blink = (seed: number) => (frame + seed) % 97 < 4;

  // A walks in, then stands
  const walking = frame >= WALK.from && frame < WALK.to;
  const ax = interpolate(frame, [WALK.from, WALK.to], [WALK.x0, WALK.x1], clamp);
  const walkPhase = walking ? ((frame - WALK.from) / (STEP_EVERY * 2)) * Math.PI * 2 + 0.001 : 0;
  const aWave = interpolate(frame, [128, 136, 150, 160, 172, 182], [0, 2.4, 2.0, 2.5, 2.1, 0], clamp);
  const laugh = frame >= 378;
  const laughBob = laugh ? Math.abs(Math.sin(frame * 0.55)) * 0.08 : 0;
  // B lifts the mug when asking, hands it over at the end
  const bArm = interpolate(frame, [212, 225, 290, 300], [0.2, 1.3, 1.3, 0.9], clamp);

  // coffee steam
  const steam = Array.from({ length: 6 }).map((_, i) => {
    const life = ((frame + i * 15) % 90) / 90;
    return { y: 1.15 + life * 0.9, x: 1.75 + Math.sin(life * 6 + i) * 0.08, o: Math.sin(life * Math.PI) * 0.5, s: 0.06 + life * 0.1 };
  });

  return (
    <>
      <CameraRig frame={frame} />
      <primitive attach="background" object={tex.sky} />
      <fog attach="fog" args={["#EBDCC8", 14, 40]} />
      <hemisphereLight args={["#FFF4E0", "#8A7A66", 1.4]} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[6, 9, 6]}
        intensity={2.2}
        color="#FFE6C4"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0005}
      />

      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={tex.stone} roughness={1} />
      </mesh>
      {/* hills */}
      <mesh position={[9, -3, -14]} scale={[10, 5, 4]}>
        <sphereGeometry args={[1, 32, 16]} />
        <meshStandardMaterial color="#4F9A4A" />
      </mesh>
      <mesh position={[-10, -3.5, -16]} scale={[12, 5.5, 4]}>
        <sphereGeometry args={[1, 32, 16]} />
        <meshStandardMaterial color="#5DA853" />
      </mesh>

      {/* the stall */}
      <group position={[0.3, 0, -2.6]}>
        <Box p={[0, 1.7, 0]} s={[7, 3.4, 0.25]} map={tex.wall} />
        <Box p={[0, 3.55, 0.7]} s={[7.6, 0.18, 1.8]} color="#8E8A82" r={[0.12, 0, 0]} />
        {/* striped awning */}
        {Array.from({ length: 10 }).map((_, i) => (
          <Box key={i} p={[-3.4 + i * 0.76, 2.95, 0.55]} s={[0.76, 0.35, 0.05]} color={i % 2 ? "#FFFFFF" : "#D94A3E"} />
        ))}
        {/* sign on posts */}
        <Box p={[-1.5, 2.1, 1.9]} s={[0.14, 4.2, 0.14]} map={tex.table} />
        <Box p={[1.5, 2.1, 1.9]} s={[0.14, 4.2, 0.14]} map={tex.table} />
        <Box p={[0, 3.85, 1.92]} s={[3.4, 0.85, 0.12]} color="#3A2418" />
        <mesh position={[0, 3.85, 1.99]}>
          <planeGeometry args={[3.2, 0.75]} />
          <meshStandardMaterial map={tex.sign} roughness={0.8} />
        </mesh>
      </group>
      <Bunting y={2.75} z={-1.6} x0={-3.6} x1={4.2} frame={frame} />
      <Fence x0={-6} x1={-2.9} z={-1.9} />
      <Fence x0={3.6} x1={7} z={-1.9} />

      {/* counter with coffee */}
      <group>
        <Box p={[1.55, 0.98, 0.2]} s={[1.8, 0.12, 1.0]} map={tex.table} />
        <Box p={[1.55, 0.48, 0.2]} s={[1.6, 0.9, 0.85]} map={tex.table} />
        <mesh position={[1.75, 1.15, 0.35]} castShadow visible={frame < 212}>
          <cylinderGeometry args={[0.13, 0.11, 0.24, 24]} />
          <meshStandardMaterial color="#F3EEE6" />
        </mesh>
        {steam.map((s, i) => (
          <mesh key={i} position={[s.x, s.y, 0.35]} visible={frame < 212}>
            <sphereGeometry args={[s.s, 12, 8]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={s.o} depthWrite={false} />
          </mesh>
        ))}
      </group>
      {/* a foreground table (depth) */}
      <Box p={[-2.6, 0.9, 1.6]} s={[1.4, 0.12, 1.0]} map={tex.table} />
      <Box p={[-2.6, 0.42, 1.6]} s={[0.15, 0.85, 0.15]} map={tex.table} />

      {/* the cast */}
      <Character
        position={[1.35, 0, -0.45]}
        outfit="tee"
        hat="beanie"
        talk={talking("B")}
        blink={blink(40)}
        lookX={-0.6}
        armR={bArm}
        armL={laugh ? 0.6 : 0.1}
        holdMug={frame >= 212}
        bob={laughBob + Math.sin(frame * 0.12) * 0.01}
        mood={laugh ? "laugh" : "smile"}
        tilt={laugh ? Math.sin(frame * 0.55) * 0.04 : 0}
      />
      <Character
        position={[ax, 0, 0.7]}
        outfit="plaid"
        hat="ranger"
        walk={walkPhase}
        talk={talking("A")}
        blink={blink(0)}
        lookX={0.6}
        armL={walking ? Math.sin(walkPhase) * 0.4 : 0}
        armR={walking ? -Math.sin(walkPhase) * 0.4 : aWave}
        bob={laughBob}
        mood={laugh ? "laugh" : frame >= 297 && frame < 372 ? "smirk" : "smile"}
        tilt={laugh ? -Math.sin(frame * 0.55) * 0.04 : 0}
      />
    </>
  );
};
