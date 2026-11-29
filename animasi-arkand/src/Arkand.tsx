import React from 'react';
import {T} from './toon';

export type Pose = {
  phase: number;
  walkAmt: number;
  hunch: number;
  armL: [number, number];
  armR: [number, number];
  headX: number;
  headZ: number;
  eyeOpen: number;
  mouth: number; // 0 tired line .. 1 big yawn
  sit: number;
  shake: number;
  time: number; // seconds, for wind flutter
  gust: number;
};

const SKIN = '#ebe8e1';
const SHIRT = '#4f9d4a';
const PANTS = '#2e3550';
const SHOE = '#5a3a26';
const HAIR = '#1b1820';
const SCARF = '#c8423a';
const STRAP = '#7a4a2a';
const OL = 0.028;

export const Arkand: React.FC<{pose: Pose; pov?: boolean}> = ({pose, pov = false}) => {
  const {phase, walkAmt, sit, time, gust} = pose;
  const sw = Math.sin(phase) * walkAmt;
  const bob = Math.abs(Math.cos(phase)) * 0.05 * walkAmt;
  const hipY = 0.85 - sit * 0.68 + bob;
  const legStand = sw * 0.55;
  const legL = legStand * (1 - sit) - (Math.PI / 2) * sit + 0.08 * sit;
  const legR = -legStand * (1 - sit) - (Math.PI / 2) * sit - 0.05 * sit;
  const shakeR = Math.sin(time * 55) * pose.shake * 0.12;
  const flutter = (k: number) => Math.sin(time * (9 + k * 2.3) + k * 1.7) * (0.25 + gust * 0.35);

  return (
    <group>
      {/* hips */}
      <group position={[0, hipY, 0]}>
        {/* legs */}
        {[
          [0.16, legL],
          [-0.16, legR],
        ].map(([x, r], i) => (
          <group key={i} position={[x, 0, 0]} rotation={[r, 0, sit * (i ? -0.12 : 0.12)]}>
            <T kind="capsule" args={[0.115, 0.55]} color={PANTS} ol={OL} position={[0, -0.39, 0]} />
            <T kind="sphere" args={[0.15]} color={SHOE} ol={OL} position={[0, -0.78, 0.07]} scale={[1, 0.62, 1.45]} />
          </group>
        ))}
        {/* torso (pivot at hips) */}
        <group rotation={[pose.hunch, Math.sin(phase) * 0.08 * walkAmt, shakeR]}>
          <T kind="capsule" args={[0.34, 0.36]} color={SHIRT} ol={OL} position={[0, 0.42, 0]} scale={[1, 1, 0.82]} />
          {/* belt */}
          <T kind="cyl" args={[0.33, 0.33, 0.08]} color="#2a2230" ol={0} position={[0, 0.06, 0]} scale={[1, 1, 0.82]} />
          {/* bag strap across chest + bag */}
          <T kind="box" args={[0.08, 0.95, 0.05]} color={STRAP} ol={0.018} position={[0.02, 0.45, 0.27]} rotation={[0.12, 0, 0.72]} />
          <T kind="box" args={[0.08, 0.95, 0.05]} color={STRAP} ol={0.018} position={[0.02, 0.45, -0.27]} rotation={[-0.12, 0, -0.72]} />
          <T kind="box" args={[0.16, 0.34, 0.42]} color="#8b5a33" ol={OL} position={[-0.38, 0.12, 0.02]} rotation={[0, 0, -0.12 + sw * 0.1]} />
          {/* arms */}
          {!pov && (
            [
              [0.4, pose.armL, 1],
              [-0.4, pose.armR, -1],
            ] as const
          ).map(([x, a, s], i) => (
            <group key={i} position={[x, 0.7, 0]} rotation={[a[0], 0, a[1] * s]}>
              <T kind="sphere" args={[0.12]} color={SHIRT} ol={OL} position={[0, 0, 0]} />
              <T kind="capsule" args={[0.085, 0.42]} color={SKIN} ol={OL} position={[0, -0.3, 0]} />
              <T kind="sphere" args={[0.12]} color={SKIN} ol={OL} position={[0, -0.6, 0]} />
            </group>
          ))}
          {/* scarf */}
          {pov ? null : <>
          <T kind="torus" args={[0.25, 0.08, 20]} color={SCARF} ol={0.022} position={[0, 0.84, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <group position={[0.12, 0.82, -0.2]} rotation={[0.3, -0.9, 1.25 + flutter(0) * 0.4]}>
            <T kind="box" args={[0.17, 0.32, 0.04]} color={SCARF} ol={0.018} position={[0, -0.15, 0]} />
            <group position={[0, -0.3, 0]} rotation={[0, 0, flutter(1) * 0.6]}>
              <T kind="box" args={[0.16, 0.3, 0.04]} color={SCARF} ol={0.018} position={[0, -0.14, 0]} />
              <group position={[0, -0.28, 0]} rotation={[0, 0, flutter(2) * 0.8]}>
                <T kind="box" args={[0.15, 0.24, 0.04]} color="#a83630" ol={0.018} position={[0, -0.11, 0]} />
              </group>
            </group>
          </group>
          </>}
          {/* head */}
          {pov ? null : (
          <group position={[0, 0.98, 0]} rotation={[pose.headX, 0, pose.headZ]}>
            <group position={[0, 0.5, 0]}>
              <T kind="sphere" args={[0.56, 32, 24]} color={SKIN} ol={0.034} />
              {/* bowl-cut hair */}
              <T kind="sphere" args={[0.585, 32, 20, 1.62]} color={HAIR} ol={0.03} rotation={[-0.32, 0, 0]} doubleSide />
              {/* wet strands */}
              <T kind="box" args={[0.07, 0.16, 0.05]} color={HAIR} ol={0.015} position={[0.06, 0.12, 0.54]} rotation={[0.2, 0, 0.3 + flutter(3) * 0.1]} />
              {/* brows (worried) */}
              <T kind="box" args={[0.2, 0.06, 0.05]} color={HAIR} ol={0.012} position={[0.19, 0.06, 0.53]} rotation={[0, 0.3, -0.28 + pose.sit * 0.15]} />
              <T kind="box" args={[0.2, 0.06, 0.05]} color={HAIR} ol={0.012} position={[-0.19, 0.06, 0.53]} rotation={[0, -0.3, 0.28 - pose.sit * 0.15]} />
              {/* eyes */}
              <T kind="sphere" args={[1, 16, 12]} color="#141018" ol={0} position={[0.18, -0.06, 0.515]} scale={[0.07, 0.11 * Math.max(0.1, pose.eyeOpen), 0.04]} />
              <T kind="sphere" args={[1, 16, 12]} color="#141018" ol={0} position={[-0.18, -0.06, 0.515]} scale={[0.07, 0.11 * Math.max(0.1, pose.eyeOpen), 0.04]} />
              {/* tired bags under eyes */}
              <T kind="torus" args={[0.06, 0.008, 10, Math.PI]} color="#8d8a92" ol={0} position={[0.18, -0.15, 0.52]} rotation={[0, 0, Math.PI]} />
              <T kind="torus" args={[0.06, 0.008, 10, Math.PI]} color="#8d8a92" ol={0} position={[-0.18, -0.15, 0.52]} rotation={[0, 0, Math.PI]} />
              {/* nose */}
              <T kind="sphere" args={[0.06]} color={SKIN} ol={0.014} position={[0, -0.15, 0.56]} scale={[1, 0.8, 0.9]} />
              {/* mouth */}
              <T kind="sphere" args={[1, 16, 12]} color="#3a1620" ol={0} position={[0, -0.31, 0.5]} scale={[0.07 + pose.mouth * 0.04, 0.015 + pose.mouth * 0.11, 0.04]} />
              {/* ears */}
              <T kind="sphere" args={[0.1]} color={SKIN} ol={0.02} position={[0.55, -0.05, 0]} scale={[0.5, 1, 0.8]} />
              <T kind="sphere" args={[0.1]} color={SKIN} ol={0.02} position={[-0.55, -0.05, 0]} scale={[0.5, 1, 0.8]} />
            </group>
          </group>
          )}
        </group>
      </group>
    </group>
  );
};
