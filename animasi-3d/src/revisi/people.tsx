// Semi-realistic cast in modern spacesuits: Arkand (dark curly hair, tan skin) and Aldi (light-green beanie).
import React from "react";
import * as THREE from "three";
import { Hand, hash, Limb, Toon } from "../bunker/toon3d";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SUIT = "#E9EBEE", SUIT_D = "#B9BEC6", JOINT = "#6E7480", GLOVE = "#3A3F48", BOOT = "#4A4F58";

type Who = "arkand" | "aldi";
const LOOK: Record<Who, { skin: string; accent: string }> = {
  arkand: { skin: "#C68A62", accent: "#E8742C" },
  aldi: { skin: "#E7C3A0", accent: "#3FA7E0" },
};

export const Head: React.FC<{ who: Who; f: number; talk?: number; turn?: number; tilt?: number; scared?: boolean; helmet?: boolean }> = ({ who, f, talk = 0, turn = 0, tilt = 0, scared, helmet = true }) => {
  const { skin } = LOOK[who];
  const blink = (f + (who === "aldi" ? 23 : 0)) % 97 < 4;
  const eyeY = scared ? 1.25 : 1;
  return (
    <group rotation={[tilt, turn, 0]}>
      <Toon color={skin} scale={[0.92, 1.08, 0.98]} rough={0.55}>
        <sphereGeometry args={[0.27, 40, 32]} />
      </Toon>
      {/* ears + nose */}
      {[-1, 1].map((s) => (
        <Toon key={s} color={skin} position={[s * 0.25, 0, 0]} scale={[0.4, 0.7, 0.55]} rough={0.55}>
          <sphereGeometry args={[0.08, 16, 12]} />
        </Toon>
      ))}
      <Toon color={skin} position={[0, -0.03, 0.255]} scale={[0.7, 1, 0.9]} rough={0.5}>
        <sphereGeometry args={[0.045, 16, 12]} />
      </Toon>
      {/* eyes */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.09, 0.04, 0.215]}>
          <mesh scale={[1, blink ? 0.12 : eyeY, 0.6]}>
            <sphereGeometry args={[0.045, 20, 14]} />
            <meshStandardMaterial color="#F6F3EE" roughness={0.2} />
          </mesh>
          {!blink ? (
            <>
              <mesh position={[0, 0, 0.022]} scale={[1, 1, 0.5]}>
                <sphereGeometry args={[0.026, 16, 12]} />
                <meshStandardMaterial color={who === "arkand" ? "#3A2414" : "#4A3020"} roughness={0.15} />
              </mesh>
              <mesh position={[0.008, 0.01, 0.034]}>
                <sphereGeometry args={[0.006, 8, 6]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </>
          ) : null}
          <mesh position={[0, 0.07 + (scared ? 0.02 : 0), 0.01]} rotation={[0, 0, s * (scared ? 0.25 : -0.05)]}>
            <boxGeometry args={[0.08, 0.016, 0.02]} />
            <meshStandardMaterial color="#24160E" />
          </mesh>
        </group>
      ))}
      {/* mouth */}
      <mesh position={[0, -0.12, 0.235]} scale={[1, 0.25 + talk * 1.6 + (scared ? 0.8 : 0), 1]}>
        <boxGeometry args={[0.09, 0.02, 0.02]} />
        <meshStandardMaterial color="#6E2A2A" roughness={0.6} />
      </mesh>
      {/* hair / beanie */}
      {who === "arkand"
        ? Array.from({ length: 46 }).map((_, i) => {
            const th = hash(i) * Math.PI * 2;
            const ph = 0.05 + hash(i + 50) * 1.15; // from the crown down to the sides
            const back = Math.cos(th) < -0.2 || ph < 0.7;
            if (!back && Math.sin(th) > 0.35 && ph > 0.9) return null; // keep the face clear
            const r = 0.275;
            const x = Math.sin(ph) * Math.sin(th) * r, y = Math.cos(ph) * r + 0.02, z = Math.sin(ph) * Math.cos(th) * r - 0.02;
            return (
              <Toon key={i} color={i % 3 ? "#2A1C14" : "#3A281C"} position={[x, y, z]} scale={0.055 + hash(i + 99) * 0.035} rough={0.8}>
                <icosahedronGeometry args={[1, 1]} />
              </Toon>
            );
          })
        : (
          <group>
            <Toon color="#2A1E16" position={[0, -0.02, -0.03]} rough={0.9}>
              <sphereGeometry args={[0.275, 32, 16, Math.PI * 0.62, Math.PI * 1.76, Math.PI * 0.35, Math.PI * 0.32]} />
            </Toon>
            <Toon color="#A8E6A1" position={[0, 0.06, -0.01]} rough={0.95}>
              <sphereGeometry args={[0.29, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </Toon>
            <Toon color="#93D68B" position={[0, 0.07, -0.01]} rotation={[Math.PI / 2 + 0.12, 0, 0]} rough={0.95}>
              <torusGeometry args={[0.285, 0.045, 10, 40]} />
            </Toon>
            {Array.from({ length: 18 }).map((_, i) => {
              const a = (i / 18) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.sin(a) * 0.33, 0.07, Math.cos(a) * 0.32 - 0.01]} rotation={[0, a, 0]}>
                  <boxGeometry args={[0.012, 0.07, 0.01]} />
                  <meshStandardMaterial color="#7BC473" />
                </mesh>
              );
            })}
            <Toon color="#BDEFB5" position={[0, 0.37, -0.02]} rough={1}>
              <icosahedronGeometry args={[0.07, 1]} />
            </Toon>
          </group>
        )}
      {helmet ? (
        <>
          <mesh position={[0, 0.02, 0.02]}>
            <sphereGeometry args={[0.44, 40, 30]} />
            <meshStandardMaterial color="#CFE6FF" transparent opacity={0.16} roughness={0.04} metalness={0.9} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.02, 0.02]} rotation={[-0.35, 0, 0]}>
            <sphereGeometry args={[0.445, 40, 20, 0, Math.PI * 2, 0, 0.75]} />
            <meshStandardMaterial color="#D9A84A" metalness={1} roughness={0.15} />
          </mesh>
        </>
      ) : null}
    </group>
  );
};

// a full body in a modern suit (origin at the feet)
export const Astronaut: React.FC<{
  who: Who; f: number; run?: boolean; sit?: boolean; talk?: number; turn?: number; wave?: number; scared?: boolean; helmet?: boolean; scale?: number; armsUp?: number;
}> = ({ who, f, run, sit, talk = 0, turn = 0, wave = 0, scared, helmet = true, scale = 1, armsUp = 0 }) => {
  const { accent } = LOOK[who];
  const ph = run ? f * 0.45 : 0;
  const sw = Math.sin(ph) * 0.7;
  const bob = run ? Math.abs(Math.sin(ph)) * 0.07 : Math.sin(f * 0.08) * 0.005;
  const leg = (s: number) => {
    const hip = V(s * 0.17, 1.02, 0);
    const knee = sit ? V(s * 0.19, 0.95, 0.5) : V(s * 0.17, 0.55, Math.sin(s * sw) * 0.3 + 0.04);
    const foot = sit ? V(s * 0.2, 0.14, 0.58) : V(s * 0.17, 0.1 + Math.max(0, -Math.sin(s * sw)) * 0.14, Math.sin(s * sw) * 0.5 - 0.06);
    return (
      <group key={s}>
        <Limb a={hip} b={knee} r={0.12} color={SUIT} />
        <Limb a={knee} b={foot} r={0.11} color={SUIT} />
        <Toon color={JOINT} position={knee.toArray() as [number, number, number]} rough={0.5} metal={0.4}>
          <sphereGeometry args={[0.125, 16, 12]} />
        </Toon>
        <Toon color={BOOT} position={[foot.x, 0.08, foot.z + 0.07]} scale={[1, 0.65, 1.5]} rough={0.6}>
          <sphereGeometry args={[0.13, 16, 12]} />
        </Toon>
      </group>
    );
  };
  const arm = (s: number) => {
    const sh = V(s * 0.42, 1.82, 0);
    const up = s > 0 ? Math.max(wave, armsUp) : armsUp;
    const elbow = sit ? V(s * 0.44, 1.45, 0.3) : V(s * (0.48 + up * 0.15), 1.45 + up * 0.55, -s * sw * 0.25 + up * 0.1);
    const hand = sit ? V(s * 0.3, 1.2, 0.55) : up > 0.05 ? V(s * (0.55 + up * 0.1), 1.6 + up * 0.75 + (s > 0 ? Math.sin(f * 0.5) * 0.08 * wave : 0), 0.15) : V(s * 0.46, 1.12, -s * sw * 0.45);
    return (
      <group key={s}>
        <Limb a={sh} b={elbow} r={0.11} color={SUIT} />
        <Limb a={elbow} b={hand} r={0.1} color={SUIT} />
        <Toon color={JOINT} position={elbow.toArray() as [number, number, number]} rough={0.5} metal={0.4}>
          <sphereGeometry args={[0.11, 16, 12]} />
        </Toon>
        <Toon color={accent} position={sh.toArray() as [number, number, number]} rough={0.5}>
          <sphereGeometry args={[0.135, 16, 12]} />
        </Toon>
        <Hand position={hand} s={0.95} color={GLOVE} grip={0.5} />
      </group>
    );
  };
  return (
    <group scale={scale} position={[0, bob, 0]}>
      {leg(-1)}
      {leg(1)}
      {/* torso + backpack */}
      <Toon color={SUIT} position={[0, 1.45, 0]} scale={[1, 1, 0.78]} rough={0.75}>
        <capsuleGeometry args={[0.36, 0.5, 10, 24]} />
      </Toon>
      <Toon color={SUIT_D} position={[0, 1.08, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]} rough={0.5} metal={0.3}>
        <torusGeometry args={[0.36, 0.05, 10, 32]} />
      </Toon>
      <Toon color="#C9CDD4" position={[0, 1.5, -0.36]} rough={0.5} metal={0.2}>
        <boxGeometry args={[0.6, 0.75, 0.26]} />
      </Toon>
      {/* chest control panel with blinking lights */}
      <Toon color="#3A3F48" position={[0, 1.55, 0.29]} rough={0.4} metal={0.5}>
        <boxGeometry args={[0.26, 0.17, 0.06]} />
      </Toon>
      {["#FF5A5A", "#FFD54F", "#5FE39A"].map((c, i) => (
        <mesh key={c} position={[-0.07 + i * 0.07, 1.56, 0.325]}>
          <sphereGeometry args={[0.018, 10, 8]} />
          <meshBasicMaterial color={(f + i * 9) % 36 < 26 ? c : "#333"} toneMapped={false} />
        </mesh>
      ))}
      <Toon color={accent} position={[0.27, 1.75, 0.18]} rotation={[0, 0.5, 0]} rough={0.6}>
        <boxGeometry args={[0.13, 0.08, 0.02]} />
      </Toon>
      {/* collar ring */}
      <Toon color={SUIT_D} position={[0, 1.98, 0]} rotation={[Math.PI / 2, 0, 0]} rough={0.3} metal={0.7}>
        <torusGeometry args={[0.24, 0.05, 12, 32]} />
      </Toon>
      {arm(-1)}
      {arm(1)}
      <group position={[0, 2.3, 0.02]}>
        <Head who={who} f={f} talk={talk} turn={turn} scared={scared} helmet={helmet} />
      </group>
    </group>
  );
};

// our own (Arkand's) arm for first-person shots: white sleeve, grey cuff, glove
export const PovArm: React.FC<{ sh: THREE.Vector3; hand: THREE.Vector3; grip?: number; s?: number; rot?: [number, number, number] }> = ({ sh, hand, grip = 0, s = 0.9, rot }) => {
  const cuff = sh.clone().lerp(hand, 0.84);
  return (
    <>
      <Limb a={sh} b={cuff} r={0.085} color={SUIT} />
      <Toon color={JOINT} position={cuff.toArray() as [number, number, number]} rough={0.45} metal={0.5}>
        <cylinderGeometry args={[0.095, 0.095, 0.06, 20]} />
      </Toon>
      <Toon color={LOOK.arkand.accent} position={sh.clone().lerp(hand, 0.45).toArray() as [number, number, number]} rough={0.6}>
        <sphereGeometry args={[0.088, 12, 10]} />
      </Toon>
      <Hand position={hand} rotation={rot} grip={grip} s={s} color={GLOVE} />
    </>
  );
};
