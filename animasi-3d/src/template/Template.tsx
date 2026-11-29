// TEMPLATE starter: copy this file for a new episode. A 3D set + two reference-style toon characters,
// episode card, big lime captions, cinematic grade. Change CAPS, the characters and the set.
import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { drawPerson, PersonPose } from "../v2/toon";
import { Glow, nebulaTex, Sky, Stars, ToonSprite } from "../v2/fx";
import { BigCaption, blinkAt, Cap, EndTitle, EpisodeCard, Grade, talkAmount } from "./Overlays";

export const TEMPLATE_DURATION = 300; // 10 s

// --- the story: who says what, when (frames at 30 fps). `hi` = words in lime.
const CAPS: Cap[] = [
  { from: 10, to: 90, text: "Ini template animasi baru.", hi: "template", who: "a" },
  { from: 95, to: 175, text: "Tinggal ganti cerita dan karakternya!", hi: "karakternya!", who: "b" },
  { from: 180, to: 250, text: "Gampang kan?", hi: "Gampang", who: "a" },
];

// --- the cast (hair: "bowl" | "peci"; suit/helmet for astronauts; shirt/pants colours; bag strap)
const A: PersonPose = { hair: "bowl", shirt: "#56704F", bag: true };
const B: PersonPose = { hair: "peci", shirt: "#B8423C" };

const Set: React.FC = () => {
  const f = useCurrentFrame();
  const { camera } = useThree();
  const z = interpolate(f, [0, TEMPLATE_DURATION], [8.5, 7.4], { extrapolateRight: "clamp", easing: Easing.bezier(0.45, 0, 0.2, 1) });
  camera.position.set(0, 2.1, z);
  camera.lookAt(0, 1.8, 0);
  return (
    <>
      <Sky map={nebulaTex("tpl", ["#120C1E", "#3A1E4A", "#1E2E5A"], 5)} />
      <Stars seed={5} />
      <hemisphereLight args={["#F4E6FF", "#2A1E3A", 0.8]} />
      <directionalLight position={[-5, 6, 4]} intensity={2} color="#FFD9C4" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#4A3A5E" roughness={1} />
      </mesh>
      <Glow position={[0, 6, -20]} size={18} color="#FF6FB0" opacity={0.5} />
      <ToonSprite frame={f} position={[-0.95, 0, 0]} height={2.9} glow="rgba(255,150,90,0.9)"
        draw={(c) => drawPerson(c, { ...A, brows: "happy", mouth: "smile", talk: talkAmount(f, CAPS, "a"), blink: blinkAt(f, 0), lookX: 0.7, armR: f > 180 ? [2.4 + Math.sin(f * 0.5) * 0.3, 0.3] : undefined }, f)} />
      <ToonSprite frame={f} position={[0.95, 0, 0.2]} height={2.9} glow="rgba(255,150,90,0.9)"
        draw={(c) => drawPerson(c, { ...B, brows: "worried", mouth: "frown", talk: talkAmount(f, CAPS, "b"), blink: blinkAt(f, 30), lookX: -0.7 }, f)} />
    </>
  );
};

export const TemplateEpisode: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#0A0612" }}>
      <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: 48, position: [0, 2, 8], near: 0.1, far: 600 }}>
        <Set />
      </ThreeCanvas>
      <Grade />
      <EpisodeCard day="Hari pertama" series="Judul Seri" episode={1} hideAt={255} />
      <EndTitle from={258} small="JUDUL" big="SERI KAMU" />
      <BigCaption caps={CAPS} />
    </AbsoluteFill>
  );
};
