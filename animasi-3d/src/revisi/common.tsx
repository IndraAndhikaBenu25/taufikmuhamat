import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import "@fontsource/oswald/700.css";
import VO from "./vo.json";

export type VoLine = { id: string; file: string; who: "narator" | "arkand" | "aldi"; from: number; to: number; text: string; hi: string };
export const LINES = VO.lines as VoLine[];
export const ACTS = VO.acts;

// how open a character's mouth is at global frame g (follows the scripted line)
export const voTalk = (g: number, who: "arkand" | "aldi") => {
  const l = LINES.find((x) => x.who === who && g >= x.from && g < x.to - 4);
  return l ? Math.abs(Math.sin((g - l.from) * 0.75)) * (0.6 + 0.4 * Math.abs(Math.sin((g - l.from) * 0.21))) : 0;
};

// image-based lighting for realistic reflections (metal, visors, glass)
export const Env: React.FC<{ intensity?: number; exposure?: number }> = ({ intensity = 0.55, exposure = 1 }) => {
  const { gl, scene } = useThree();
  useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  }, [gl, scene]);
  scene.environmentIntensity = intensity;
  gl.toneMappingExposure = exposure;
  return null;
};

// physically based daytime sky (atmospheric scattering)
export const SkyDome: React.FC<{ elevation?: number; azimuth?: number; turbidity?: number; rayleigh?: number }> = ({ elevation = 18, azimuth = 200, turbidity = 6, rayleigh = 1.6 }) => {
  const sky = useMemo(() => {
    const s = new Sky();
    s.scale.setScalar(380);
    return s;
  }, []);
  const u = sky.material.uniforms;
  u.turbidity.value = turbidity;
  u.rayleigh.value = rayleigh;
  u.mieCoefficient.value = 0.006;
  u.mieDirectionalG.value = 0.85;
  const phi = THREE.MathUtils.degToRad(90 - elevation), th = THREE.MathUtils.degToRad(azimuth);
  u.sunPosition.value.setFromSphericalCoords(1, phi, th);
  return <primitive object={sky} />;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const NAME: Record<string, string> = { arkand: "ARKAND", aldi: "ALDI", narator: "" };
const TAG: Record<string, string> = { arkand: "#E8742C", aldi: "#7BD66F", narator: "#FFFFFF" };

// subtitles: characters get the big punchy caption with a name tag, the narrator gets a cinematic italic line
export const Subtitles: React.FC = () => {
  const g = useCurrentFrame();
  const l = LINES.find((x) => g >= x.from && g < x.to);
  if (!l) return null;
  const s = interpolate(g, [l.from, l.from + 6], [0.8, 1], { ...clamp, easing: Easing.bezier(0.34, 1.6, 0.64, 1) });
  const fade = interpolate(g, [l.to - 5, l.to], [1, 0], clamp);
  if (l.who === "narator") {
    return (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 1330, opacity: fade }}>
        <div style={{ maxWidth: 900, textAlign: "center", fontFamily: "Oswald, sans-serif", fontWeight: 700, fontSize: 56, lineHeight: 1.25, letterSpacing: 1.5, color: "#F4EEE4", textShadow: "0 3px 12px rgba(0,0,0,0.9), 0 0 2px #000", fontStyle: "italic" }}>
          {l.text}
        </div>
      </AbsoluteFill>
    );
  }
  const hi = l.hi.split(" ").filter(Boolean);
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 1110, opacity: fade }}>
      <div style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, fontSize: 40, letterSpacing: 8, color: "#17151A", background: TAG[l.who], padding: "2px 22px", borderRadius: 10, marginBottom: 14 }}>{NAME[l.who]}</div>
      <div style={{ scale: String(s), maxWidth: 940, textAlign: "center", lineHeight: 1.08 }}>
        {l.text.toUpperCase().split(" ").map((w, i) => (
          <span key={i} style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, fontSize: 104, letterSpacing: 1, color: hi.includes(w) ? "#FFD84A" : "#FFFFFF", WebkitTextStroke: "15px #17151A", paintOrder: "stroke fill", textShadow: "0 8px 0 #17151A, 0 0 24px rgba(0,0,0,0.6)", marginRight: 24, display: "inline-block" }}>
            {w}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// film look: grain + vignette + a gentle letterbox
export const FilmLook: React.FC<{ warm?: boolean }> = ({ warm }) => {
  const g = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: warm ? "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(25,12,0,0.55) 100%)" : "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,4,10,0.6) 100%)" }} />
      <AbsoluteFill style={{ opacity: 0.07, mixBlendMode: "overlay", backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='" + (g % 7) + "'/></filter><rect width='240' height='240' filter='url(%23n)'/></svg>\")" }} />
    </>
  );
};
