// "TERDAMPAR — Revisi": realistic look, modern suits, Arkand + Aldi, narrator + character voices, dramatic sound.
import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/oswald/700.css";
import "@fontsource/jetbrains-mono/700.css";
import { Act1, Act2, ACT1_LEN, ACT2_LEN } from "./EscapeR";
import { Act3, LAND_LEN } from "./StrandedR";
import { ACTS, FilmLook, Subtitles } from "./common";

export const TRANS_LEN = ACTS.land - ACTS.trans; // 210
export const REVISI_DURATION = ACTS.land + LAND_LEN; // 2470 = 82 s

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// after the crash: black, a planet rim at dawn, "PLANET ANTAH BERANTAH"
const Transition: React.FC = () => {
  const f = useCurrentFrame();
  const rise = interpolate(f, [0, TRANS_LEN], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0, 0.2, 1) });
  const title = interpolate(f, [55, 85], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const sub = "LOKASI: TIDAK DIKETAHUI";
  const typed = sub.slice(0, Math.max(0, Math.floor((f - 20) / 2)));
  const out = interpolate(f, [TRANS_LEN - 25, TRANS_LEN], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", opacity: out }}>
      {/* stars */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(1.5px 1.5px at 12% 18%, #fff, transparent), radial-gradient(1px 1px at 72% 12%, #fff, transparent), radial-gradient(1.5px 1.5px at 40% 30%, #cde, transparent), radial-gradient(1px 1px at 85% 40%, #fff, transparent), radial-gradient(1px 1px at 22% 45%, #fff, transparent), radial-gradient(1.5px 1.5px at 60% 8%, #fde, transparent), radial-gradient(1px 1px at 92% 22%, #fff, transparent), radial-gradient(1px 1px at 5% 35%, #fff, transparent)", opacity: 0.8 }} />
      {/* the planet's rim catching the light of two suns */}
      <div style={{ position: "absolute", left: -900, right: -900, top: 1250 - rise * 120, height: 2400, borderRadius: "50%", background: "radial-gradient(ellipse at 50% 0%, #4A3A12 0%, #140F04 30%, #000 60%)", boxShadow: `0 -8px 40px rgba(255,214,150,${0.5 + rise * 0.4}), 0 -2px 6px rgba(255,240,210,${0.7 + 0.3 * rise}), 0 -60px 160px rgba(255,150,200,${0.25 * rise})` }} />
      <div style={{ position: "absolute", left: 540 - 60, top: 1210 - rise * 150, width: 120, height: 120, borderRadius: 60, background: "radial-gradient(circle, #FFF7DC 0%, rgba(255,220,150,0.6) 35%, rgba(255,200,120,0) 70%)", opacity: rise }} />
      <div style={{ position: "absolute", left: 640, top: 1235 - rise * 110, width: 70, height: 70, borderRadius: 35, background: "radial-gradient(circle, #FFE3F0 0%, rgba(255,160,210,0.6) 35%, rgba(255,160,210,0) 70%)", opacity: rise * 0.9 }} />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 560 }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 34, letterSpacing: 6, color: "#9FE3B5" }}>{typed}<span style={{ opacity: f % 20 < 10 ? 1 : 0 }}>▌</span></div>
        <div style={{ marginTop: 30, opacity: title, scale: String(0.92 + 0.08 * title), letterSpacing: 6 + (1 - title) * 30, textAlign: "center", fontFamily: "Oswald, sans-serif", fontWeight: 700, color: "#F4EEE4", textShadow: "0 0 30px rgba(255,200,140,0.35)" }}>
          <div style={{ fontSize: 70, color: "#FFD84A" }}>PLANET</div>
          <div style={{ fontSize: 124, lineHeight: 1 }}>ANTAH BERANTAH</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const TerdamparRevisi: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Sequence durationInFrames={ACT1_LEN} name="1 · Kabur dari kapal induk">
      <Act1 />
    </Sequence>
    <Sequence from={ACTS.pilot} durationInFrames={ACT2_LEN} name="2 · Mengendalikan kapal">
      <Act2 />
    </Sequence>
    <Sequence from={ACTS.trans} durationInFrames={TRANS_LEN} name="Transisi · Planet antah berantah">
      <Transition />
    </Sequence>
    <Sequence from={ACTS.land} durationInFrames={LAND_LEN} name="3 · Terdampar">
      <Act3 />
    </Sequence>
    <FilmLook />
    <Subtitles />
    {/* one mixed track: score + dramatic SFX + voices (scripts/gen-audio-revisi.cjs) */}
    <Audio src={staticFile("revisi.wav")} />
  </AbsoluteFill>
);
