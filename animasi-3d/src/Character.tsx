import React, { useMemo } from "react";
import * as THREE from "three";
import { plaidTexture } from "./textures";

// A flat, cut-out cartoon person standing in the 3D world (the "2.5D" look):
// round white head with a thick outline, a pill-shaped shirt, stick legs and arms.
const INK = "#3B1F1F";

export type CharProps = {
  position: [number, number, number];
  scale?: number;
  outfit: "plaid" | "tee" | "space";
  hat: "ranger" | "beanie" | "helmet";
  flag?: number; // 0..1 flag raised in the left hand
  walk?: number; // walk-cycle phase (radians); 0 = standing
  bob?: number; // vertical body offset
  talk?: number; // 0..1 mouth openness
  blink?: boolean;
  lookX?: number; // -1..1 pupils left/right
  armL?: number; // radians, arm swing from hanging (+ = forward/up)
  armR?: number;
  mood?: "smile" | "laugh" | "smirk";
  holdMug?: boolean;
  tilt?: number;
};

const Basic: React.FC<{ color?: string; map?: THREE.Texture; side?: THREE.Side }> = ({ color = "#fff", map, side }) => (
  <meshBasicMaterial color={color} map={map ?? null} toneMapped={false} side={side ?? THREE.FrontSide} />
);

const pill = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  const x = -w / 2;
  s.moveTo(x + r, 0);
  s.lineTo(x + w - r, 0);
  s.quadraticCurveTo(x + w, 0, x + w, r);
  s.lineTo(x + w, h - r);
  s.quadraticCurveTo(x + w, h, x + w - r, h);
  s.lineTo(x + r, h);
  s.quadraticCurveTo(x, h, x, h - r);
  s.lineTo(x, r);
  s.quadraticCurveTo(x, 0, x + r, 0);
  return new THREE.ShapeGeometry(s, 16);
};

const Arm: React.FC<{ x: number; angle: number; mug?: boolean }> = ({ x, angle, mug }) => (
  <group position={[x, 1.58, 0.03]} rotation={[0, 0, angle]}>
    <mesh position={[0, -0.33, 0]} castShadow>
      <boxGeometry args={[0.05, 0.66, 0.01]} />
      <Basic color={INK} />
    </mesh>
    <mesh position={[0, -0.68, 0.005]}>
      <circleGeometry args={[0.06, 20]} />
      <Basic color={INK} />
    </mesh>
    {mug ? (
      <group position={[0, -0.74, 0.12]} rotation={[0, 0, -angle]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.13, 0.11, 0.26, 24]} />
          <meshStandardMaterial color="#F3EEE6" />
        </mesh>
        <mesh position={[0.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.06, 0.018, 8, 16]} />
          <meshStandardMaterial color="#F3EEE6" />
        </mesh>
      </group>
    ) : null}
  </group>
);

export const Character: React.FC<CharProps> = ({
  position,
  scale = 1,
  outfit,
  hat,
  walk = 0,
  bob = 0,
  talk = 0,
  blink = false,
  lookX = 0,
  armL = 0,
  armR = 0,
  mood = "smile",
  holdMug = false,
  tilt = 0,
  flag = 0,
}) => {
  const body = useMemo(() => pill(0.66, 0.92, 0.3), []);
  const bodyOutline = useMemo(() => pill(0.74, 1.0, 0.34), []);
  const plaid = useMemo(() => plaidTexture(), []);
  const crown = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.42, 0);
    s.lineTo(0.42, 0);
    s.lineTo(0.32, 0.36);
    s.quadraticCurveTo(0, 0.44, -0.32, 0.36);
    s.lineTo(-0.42, 0);
    return new THREE.ShapeGeometry(s, 12);
  }, []);

  const legSwing = Math.sin(walk) * 0.45;
  const step = walk !== 0 ? Math.abs(Math.sin(walk)) * 0.06 : 0;
  const mouthOpen = mood === "laugh" ? 0.8 + 0.2 * talk : 0.35 + 0.65 * talk;

  return (
    <group position={position} scale={scale}>
      <group position={[0, bob + step, 0]} rotation={[0, 0, tilt]}>
        {/* legs (pivot at the hips) */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.13, 0.82, 0]} rotation={[0, 0, side * legSwing * 0.6]}>
            <mesh position={[0, -0.4, 0]} castShadow>
              <boxGeometry args={[0.05, 0.8, 0.01]} />
              <Basic color={INK} />
            </mesh>
            <mesh position={[side * 0.05, -0.8, 0.005]} scale={[1.6, 0.8, 1]}>
              <circleGeometry args={[0.07, 20]} />
              <Basic color={INK} />
            </mesh>
          </group>
        ))}

        {/* shirt */}
        <mesh geometry={bodyOutline} position={[0, 0.7, -0.01]} castShadow>
          <Basic color={INK} />
        </mesh>
        <mesh geometry={body} position={[0, 0.74, 0]}>
          {outfit === "plaid" ? <Basic map={plaid} /> : <Basic color={outfit === "space" ? "#F1F3F7" : "#4F86C6"} />}
        </mesh>
        {outfit === "plaid"
          ? [-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.16, 1.18, 0.006]}>
                <boxGeometry args={[0.07, 0.88, 0.002]} />
                <Basic color="#E8B93A" />
              </mesh>
            ))
          : null}

        {outfit === "space" ? (
          <>
            <mesh position={[0, 0.98, 0.006]}>
              <boxGeometry args={[0.66, 0.08, 0.002]} />
              <Basic color="#9AA3B5" />
            </mesh>
            <mesh position={[0, 1.3, 0.006]}>
              <boxGeometry args={[0.26, 0.18, 0.002]} />
              <Basic color="#5E6B85" />
            </mesh>
            {["#E85D4A", "#F2C84B", "#5FD08A"].map((c, i) => (
              <mesh key={c} position={[-0.07 + i * 0.07, 1.3, 0.008]}>
                <circleGeometry args={[0.025, 12]} />
                <Basic color={c} />
              </mesh>
            ))}
            <mesh position={[0, 1.2, -0.03]}>
              <boxGeometry args={[0.86, 0.7, 0.02]} />
              <Basic color="#B9C0CE" />
            </mesh>
          </>
        ) : null}
        {flag > 0 ? (
          <group position={[-0.62, 0.4 - flag * 0.4, 0.05]}>
            <mesh position={[0, 1.0, 0]}>
              <boxGeometry args={[0.035, 2.0, 0.02]} />
              <Basic color="#D8DCE4" />
            </mesh>
            <mesh position={[-0.28, 1.78, 0.005]} rotation={[0, 0, Math.sin(flag * 9) * 0.04]}>
              <boxGeometry args={[0.54, 0.2, 0.002]} />
              <Basic color="#E23B3B" />
            </mesh>
            <mesh position={[-0.28, 1.58, 0.005]}>
              <boxGeometry args={[0.54, 0.2, 0.002]} />
              <Basic color="#FFFFFF" />
            </mesh>
          </group>
        ) : null}
        <Arm x={-0.31} angle={-0.12 - armL} />
        <Arm x={0.31} angle={0.12 + armR} mug={holdMug} />

        {/* head */}
        <group position={[0, 2.12, 0.02]}>
          <mesh castShadow>
            <circleGeometry args={[0.58, 48]} />
            <Basic color={INK} />
          </mesh>
          <mesh position={[0, 0, 0.005]}>
            <circleGeometry args={[0.53, 48]} />
            <Basic color="#FFFFFF" />
          </mesh>
          {/* eyes */}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.18 + lookX * 0.05, 0.06, 0.012]}>
              {mood === "laugh" ? (
                <mesh rotation={[0, 0, 0]}>
                  <ringGeometry args={[0.05, 0.075, 20, 1, 0, Math.PI]} />
                  <Basic color={INK} />
                </mesh>
              ) : (
                <mesh scale={[1, blink ? 0.12 : 1, 1]}>
                  <circleGeometry args={[0.07, 24]} />
                  <Basic color={INK} />
                </mesh>
              )}
            </group>
          ))}
          {/* brows */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.18, 0.21 + (mood === "smirk" && s > 0 ? 0.03 : 0), 0.012]} rotation={[0, 0, s * (mood === "smirk" ? 0.15 : -0.08)]}>
              <boxGeometry args={[0.16, 0.035, 0.002]} />
              <Basic color={INK} />
            </mesh>
          ))}
          {/* mouth: a half-disc that opens with the voice */}
          <mesh position={[0.02, -0.16, 0.012]} scale={[mood === "smirk" ? 0.8 : 1, mouthOpen, 1]} rotation={[0, 0, mood === "smirk" ? 0.12 : 0]}>
            <circleGeometry args={[0.15, 32, Math.PI, Math.PI]} />
            <Basic color={INK} />
          </mesh>

          {hat === "helmet" ? (
            <group>
              <mesh position={[0, 0, -0.03]}>
                <circleGeometry args={[0.78, 48]} />
                <Basic color={INK} />
              </mesh>
              <mesh position={[0, 0, -0.025]}>
                <circleGeometry args={[0.74, 48]} />
                <Basic color="#DDE2EA" />
              </mesh>
              <mesh position={[0, 0, 0.03]}>
                <circleGeometry args={[0.68, 48]} />
                <meshBasicMaterial color="#9FD8FF" transparent opacity={0.22} toneMapped={false} depthWrite={false} />
              </mesh>
              <mesh position={[-0.3, 0.32, 0.035]} rotation={[0, 0, 0.7]}>
                <ringGeometry args={[0.5, 0.56, 24, 1, 0.2, 0.9]} />
                <meshBasicMaterial color="#FFFFFF" transparent opacity={0.7} toneMapped={false} depthWrite={false} />
              </mesh>
              <mesh position={[0.62, 0.45, -0.02]} rotation={[0, 0, -0.4]}>
                <boxGeometry args={[0.03, 0.4, 0.01]} />
                <Basic color={INK} />
              </mesh>
            </group>
          ) : hat === "ranger" ? (
            <group position={[0, 0.36, 0.03]}>
              <mesh scale={[1, 0.22, 1]} position={[0, 0.02, -0.002]}>
                <circleGeometry args={[0.92, 48]} />
                <Basic color={INK} />
              </mesh>
              <mesh scale={[1, 0.18, 1]} position={[0, 0.03, 0]}>
                <circleGeometry args={[0.87, 48]} />
                <Basic color="#A9824E" />
              </mesh>
              <mesh geometry={crown} position={[0, 0.06, 0.004]} scale={1.06}>
                <Basic color={INK} />
              </mesh>
              <mesh geometry={crown} position={[0, 0.08, 0.006]}>
                <Basic color="#A9824E" />
              </mesh>
              <mesh position={[0, 0.13, 0.008]}>
                <boxGeometry args={[0.8, 0.09, 0.002]} />
                <Basic color="#5B3A22" />
              </mesh>
              <mesh position={[0, 0.3, 0.01]}>
                <circleGeometry args={[0.08, 24]} />
                <Basic color="#F2C84B" />
              </mesh>
            </group>
          ) : (
            <group position={[0, 0.18, 0.025]}>
              <mesh position={[0, 0.02, -0.002]} scale={[1, 0.86, 1]}>
                <circleGeometry args={[0.6, 40, 0, Math.PI]} />
                <Basic color={INK} />
              </mesh>
              <mesh position={[0, 0.04, 0]} scale={[1, 0.8, 1]}>
                <circleGeometry args={[0.55, 40, 0, Math.PI]} />
                <Basic color="#D9483B" />
              </mesh>
              <mesh position={[0, 0.02, 0.004]}>
                <boxGeometry args={[1.12, 0.17, 0.002]} />
                <Basic color="#B83328" />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
};
