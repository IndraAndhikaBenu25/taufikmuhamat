import React from 'react';
import {T, rand} from './toon';
import {gateLeftAngle, gateRightAngle, LOCK_BREAK, FPS} from './timeline';

const STONE = '#9c4a32';
const STONE_D = '#6e3b2a';
const STONE_L = '#b8704f';
const ROOF = '#4a3a33';
const WOOD = '#5b3d2c';
const VINE = '#3f6b3a';
const IRON = '#2b2d36';
const DARK = '#141722';

const Crenels: React.FC<{x0: number; x1: number; y: number; z: number; skip?: number[]}> = ({x0, x1, y, z, skip = []}) => {
  const out: React.ReactNode[] = [];
  let i = 0;
  for (let x = x0 + 0.35; x < x1; x += 1.0, i++) {
    if (skip.includes(i)) continue;
    out.push(<T key={i} kind="box" args={[0.55, 0.5, 0.7]} color={STONE} ol={0.04} position={[x, y + 0.25, z]} />);
  }
  return <>{out}</>;
};

const Vines: React.FC<{x: number; y: number; z: number; n: number; seed: number; w?: number}> = ({x, y, z, n, seed, w = 1.2}) => (
  <>
    {Array.from({length: n}).map((_, i) => (
      <T
        key={i}
        kind="sphere"
        args={[0.16 + rand(seed + i) * 0.14, 10, 8]}
        color={i % 3 ? VINE : '#335a30'}
        ol={0.025}
        position={[x + (rand(seed + i * 3) - 0.5) * w, y - rand(seed + i * 7) * 2.4, z]}
        scale={[1, 1, 0.5]}
      />
    ))}
  </>
);

const GateDoor: React.FC<{side: 1 | -1; angle: number}> = ({side, angle}) => {
  // hinge at x = side*1.3 ; door spans toward x = 0
  const bars = [];
  for (let i = 0; i < 6; i++) {
    const x = -side * (0.12 + i * 0.22);
    bars.push(
      <group key={i}>
        <T kind="cyl" args={[0.035, 0.035, 3.9, 8]} color={IRON} ol={0.018} position={[x, 1.95, 0]} />
        <T kind="cone" args={[0.07, 0.22, 6]} color={IRON} ol={0.015} position={[x, 4.0, 0]} />
      </group>,
    );
  }
  return (
    <group position={[side * 1.3, 0, 6.5]} rotation={[0, angle, 0]}>
      {bars}
      <T kind="box" args={[1.3, 0.09, 0.07]} color={IRON} ol={0.018} position={[-side * 0.65, 0.35, 0]} />
      <T kind="box" args={[1.3, 0.09, 0.07]} color={IRON} ol={0.018} position={[-side * 0.65, 3.4, 0]} />
      <T kind="torus" args={[0.38, 0.03, 18]} color={IRON} ol={0.015} position={[-side * 0.65, 1.9, 0]} />
    </group>
  );
};

export const Palace: React.FC<{frame: number}> = ({frame}) => {
  const aL = gateLeftAngle(frame);
  const aR = gateRightAngle(frame);
  // padlock + chain fall after the lock breaks
  const tf = Math.max(0, frame - LOCK_BREAK) / FPS;
  const lockY = Math.max(0.12, 2.0 - 4.9 * tf * tf * 2.2);
  const lockRot = Math.min(tf * 6, 1.4);

  return (
    <group>
      {/* ---------- front perimeter wall ---------- */}
      {[
        [-7.0, 11.4],
        [7.0, 11.4],
      ].map(([cx, w], i) => (
        <group key={i}>
          <T kind="box" args={[w, 3.6, 0.7]} color={STONE} brick ol={0.05} position={[cx, 1.8, 6.5]} />
          <T kind="box" args={[w, 0.25, 0.85]} color={STONE_L} ol={0.04} position={[cx, 3.6, 6.5]} />
          <Crenels x0={cx - w / 2} x1={cx + w / 2} y={3.7} z={6.5} skip={i ? [2, 3, 4] : [7]} />
        </group>
      ))}
      {/* broken chunk + fallen blocks */}
      <T kind="box" args={[1.6, 1.1, 0.8]} color={DARK} ol={0} position={[4.6, 3.3, 6.5]} />
      {[0, 1, 2, 3, 4].map((i) => (
        <T key={i} kind="box" args={[0.6, 0.45, 0.55]} color={i % 2 ? STONE_D : STONE} ol={0.035}
          position={[4.0 + i * 0.5, 0.22 + (i === 2 ? 0.4 : 0), 7.6 + rand(i) * 1.2]} rotation={[rand(i + 9) * 0.6, rand(i + 4) * 2, rand(i + 2) * 0.5]} />
      ))}
      {/* stone bricks texture on wall (a few darker bricks) */}
      {Array.from({length: 26}).map((_, i) => {
        const side = i % 2 ? 1 : -1;
        return (
          <T key={i} kind="box" args={[0.7, 0.32, 0.06]} color={i % 3 ? STONE_D : STONE_L} ol={0}
            position={[side * (2.2 + rand(i) * 9.5), 0.4 + rand(i + 50) * 2.8, 6.88]} />
        );
      })}
      <Vines x={-3.2} y={3.6} z={6.9} n={14} seed={3} />
      <Vines x={8.5} y={3.6} z={6.9} n={10} seed={41} />
      {/* gate pillars */}
      {[-1.6, 1.6].map((x, i) => (
        <group key={i}>
          <T kind="box" args={[0.9, 4.9, 0.95]} color={STONE_L} brick="#e0b8a0" ol={0.05} position={[x, 2.45, 6.5]} />
          <T kind="box" args={[1.1, 0.3, 1.15]} color={STONE} ol={0.04} position={[x, 5.0, 6.5]} />
          {i === 0 ? (
            <T kind="sphere" args={[0.42, 18, 14]} color={STONE_L} ol={0.04} position={[x, 5.55, 6.5]} />
          ) : (
            <T kind="sphere" args={[0.42, 18, 14, 1.6]} color={STONE_L} ol={0.04} position={[x + 0.4, 0.3, 7.6]} rotation={[0.4, 0, 2.2]} />
          )}
        </group>
      ))}
      {/* arch sign */}
      <T kind="torus" args={[1.55, 0.12, 24, Math.PI]} color={IRON} ol={0.02} position={[0, 4.6, 6.5]} />
      <GateDoor side={-1} angle={aL} />
      <GateDoor side={1} angle={aR} />
      {/* chain + padlock */}
      {frame < LOCK_BREAK ? (
        <group position={[0, 1.95, 6.56]}>
          {[-0.2, -0.07, 0.07, 0.2].map((x, i) => (
            <T key={i} kind="torus" args={[0.07, 0.02, 12]} color="#6b5b4a" ol={0.012} position={[x, Math.sin(frame * 0.4 + i) * 0.02, 0]} rotation={[0, i % 2 ? Math.PI / 2 : 0, 0]} />
          ))}
          <T kind="box" args={[0.2, 0.24, 0.1]} color="#8a6a3a" ol={0.016} position={[0, -0.2, 0.02]} rotation={[0, 0, Math.sin(frame * 0.3) * 0.15]} />
        </group>
      ) : (
        <group position={[0.1 + tf * 0.6, lockY, 6.3 - tf * 0.2]} rotation={[0, 0, lockRot]}>
          <T kind="box" args={[0.2, 0.24, 0.1]} color="#8a6a3a" ol={0.016} />
          <T kind="torus" args={[0.07, 0.02, 12]} color="#6b5b4a" ol={0.012} position={[0.15, 0.12, 0]} />
        </group>
      )}

      {/* ---------- courtyard ---------- */}
      {Array.from({length: 7}).map((_, i) => (
        <T key={i} kind="box" args={[1.0, 0.05, 0.6]} color={i % 2 ? STONE_D : STONE} ol={0.02}
          position={[-0.4 + (rand(i + 70) - 0.5) * 0.3, 0.025, 6.0 - i * 0.45]} rotation={[0, (rand(i) - 0.5) * 0.3, 0]} />
      ))}

      {/* ---------- terrace (teras) ---------- */}
      <T kind="box" args={[10, 1.0, 3.4]} color={STONE} brick ol={0.05} position={[0, 0.5, -0.3]} />
      <T kind="box" args={[10.2, 0.12, 3.6]} color={STONE_L} ol={0.03} position={[0, 1.0, -0.3]} />
      {/* stairs: 4 steps between z=3.0 and z=1.4 */}
      {[0, 1, 2, 3].map((i) => (
        <T key={i} kind="box" args={[3.6, 0.25 * (i + 1), 0.42]} color={i % 2 ? STONE_L : STONE} ol={0.03}
          position={[-0.4, 0.125 * (i + 1), 2.8 - i * 0.4]} />
      ))}
      {/* pillars */}
      {[-4.2, -1.9, 1.9, 4.2].map((x, i) => (
        <group key={i}>
          <T kind="box" args={[0.6, 0.3, 0.6]} color={STONE_L} ol={0.03} position={[x, 1.2, 1.1]} />
          <T kind="cyl" args={[0.22, 0.25, 3.3, 16]} color={i === 3 ? STONE_D : STONE_L} ol={0.035} position={[x, 2.95, 1.1]} rotation={[0, 0, i === 3 ? 0.02 : 0]} />
          <T kind="box" args={[0.62, 0.3, 0.62]} color={STONE_L} ol={0.03} position={[x, 4.6, 1.1]} />
        </group>
      ))}
      {/* roof slab + tiled roof */}
      <T kind="box" args={[10.4, 0.3, 4.0]} color={STONE} ol={0.045} position={[0, 4.9, -0.2]} />
      <T kind="box" args={[10.8, 0.25, 3.0]} color={ROOF} ol={0.045} position={[0, 5.55, 0.65]} rotation={[0.45, 0, 0]} />
      <T kind="box" args={[10.8, 0.25, 2.2]} color={ROOF} ol={0.045} position={[0, 5.9, -1.2]} rotation={[-0.55, 0, 0]} />
      {/* missing tiles */}
      <T kind="box" args={[1.2, 0.3, 0.9]} color={DARK} ol={0} position={[2.6, 5.62, 0.7]} rotation={[0.45, 0, 0]} />

      {/* ---------- main hall ---------- */}
      <T kind="box" args={[13, 7.5, 6]} color={STONE} brick ol={0.06} position={[0, 3.75, -5.0]} />
      <T kind="box" args={[13.4, 0.4, 6.4]} color={STONE_L} ol={0.05} position={[0, 7.6, -5.0]} />
      <Crenels x0={-6.5} x1={6.5} y={7.8} z={-2.1} skip={[4, 9]} />
      {/* boarded door */}
      <group position={[1.1, 1.0, -1.95]}>
        <T kind="box" args={[2.0, 3.3, 0.12]} color={WOOD} ol={0.04} position={[0, 1.65, 0]} />
        <T kind="torus" args={[1.0, 0.12, 20, Math.PI]} color={STONE_L} ol={0.03} position={[0, 3.3, 0.02]} />
        <T kind="box" args={[2.4, 0.22, 0.08]} color="#7a5638" ol={0.025} position={[0, 2.4, 0.1]} rotation={[0, 0, 0.35]} />
        <T kind="box" args={[2.4, 0.22, 0.08]} color="#7a5638" ol={0.025} position={[0, 1.2, 0.1]} rotation={[0, 0, -0.3]} />
        <T kind="sphere" args={[0.07]} color="#c9a04a" ol={0.015} position={[0.6, 1.5, 0.1]} />
      </group>
      {/* windows (dark, one boarded) */}
      {[-4.5, -2.4, 3.6, 5.4].map((x, i) => (
        <group key={i}>
          <T kind="box" args={[0.9, 1.5, 0.1]} color={DARK} ol={0.03} position={[x, i < 2 ? 6.2 : 6.2, -1.98]} />
          <T kind="box" args={[1.0, 0.15, 0.15]} color={STONE_L} ol={0.02} position={[x, 5.4, -1.92]} />
          {i === 2 ? <T kind="box" args={[1.1, 0.18, 0.08]} color={WOOD} ol={0.02} position={[x, 6.3, -1.88]} rotation={[0, 0, 0.5]} /> : null}
        </group>
      ))}
      <Vines x={-5.6} y={7.4} z={-1.9} n={16} seed={88} w={1.6} />
      <Vines x={4.6} y={4.6} z={-1.9} n={9} seed={120} />

      {/* ---------- central keep ---------- */}
      <T kind="box" args={[5, 6, 5]} color={STONE_L} brick="#d9b49c" ol={0.06} position={[0, 10.5, -6.0]} />
      <T kind="cone" args={[3.9, 4.2, 4]} color={ROOF} ol={0.06} position={[0, 15.6, -6.0]} rotation={[0, Math.PI / 4, 0]} />
      <T kind="box" args={[1.2, 1.8, 0.1]} color={DARK} ol={0.04} position={[0, 12.0, -3.48]} />
      {/* ---------- side towers ---------- */}
      <T kind="cyl" args={[1.7, 1.9, 11, 20]} color={STONE} brick ol={0.06} position={[-7.6, 5.5, -3.0]} />
      <T kind="cyl" args={[2.0, 2.0, 0.5, 20]} color={STONE_L} ol={0.05} position={[-7.6, 11.2, -3.0]} />
      <T kind="cone" args={[2.4, 4.0, 20]} color={ROOF} ol={0.06} position={[-7.6, 13.4, -3.0]} />
      <T kind="cyl" args={[1.7, 1.9, 8.2, 20]} color={STONE_D} brick="#c9a08a" ol={0.06} position={[7.6, 4.1, -3.0]} />
      {/* broken tower top: tilted, half-collapsed roof */}
      <T kind="cone" args={[2.3, 3.2, 20]} color={ROOF} ol={0.06} position={[8.2, 8.9, -3.0]} rotation={[0.1, 0, -0.55]} />
      {[0, 1, 2].map((i) => (
        <T key={i} kind="box" args={[0.7, 0.5, 0.6]} color={STONE_D} ol={0.03} position={[9.2 + i * 0.6, 0.25, -0.5 + i * 0.7]} rotation={[0, i, 0.2]} />
      ))}
      {[-7.6, 7.6].map((x, i) => (
        <T key={i} kind="box" args={[0.6, 1.2, 0.1]} color={DARK} ol={0.025} position={[x, 6.5, -1.12]} />
      ))}
    </group>
  );
};
