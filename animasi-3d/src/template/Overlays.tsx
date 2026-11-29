// TEMPLATE overlays (the "Penjelajah Antariksa v2" look): episode card, big 2-word captions, end title, cinematic grade.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import "@fontsource/montserrat/900.css";
import "@fontsource/jetbrains-mono/700.css";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.2, 1);

export type Cap = { from: number; to: number; text: string; hi: string; who?: string };

// "● HARI PERTAMA / 06:12 / JUDUL - EPISODE 1" card, top-left
export const EpisodeCard: React.FC<{ day: string; series: string; episode: number; startMin?: number; hideAt?: number }> = ({ day, series, episode, startMin = 6 * 60 + 12, hideAt = 1e9 }) => {
  const f = useCurrentFrame();
  const inK = interpolate(f, [6, 20], [0, 1], { ...clamp, easing: ease });
  const mins = startMin + Math.floor(f / 18);
  const hh = String(Math.floor(mins / 60) % 24).padStart(2, "0"), mm = String(mins % 60).padStart(2, "0");
  const fade = interpolate(f, [hideAt - 6, hideAt + 6], [1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: 70, top: 300, opacity: inK * fade, translate: `${(1 - inK) * -40}px 0`, background: "rgba(18,14,26,0.72)", borderLeft: "8px solid #E23B4F", borderRadius: 14, padding: "22px 34px 24px 30px", fontFamily: "'JetBrains Mono', monospace", boxShadow: "0 10px 40px rgba(0,0,0,0.35)" }}>
      <div style={{ color: "#FF5A6E", fontSize: 34, letterSpacing: 3, display: "flex", alignItems: "center", gap: 14 }}>
        <span style={{ width: 16, height: 16, borderRadius: 8, background: "#FF5A6E", opacity: f % 30 < 18 ? 1 : 0.25 }} />
        {day.toUpperCase()}
      </div>
      <div style={{ color: "#FFFFFF", fontSize: 104, lineHeight: 1.05, margin: "6px 0 8px" }}>{`${hh}:${mm}`}</div>
      <div style={{ color: "#F1ECF4", fontSize: 32, letterSpacing: 3 }}>{`${series.toUpperCase()} - EPISODE ${episode}`}</div>
    </div>
  );
};

// big uppercase captions, 2 words at a time, highlighted words in lime
export const BigCaption: React.FC<{ caps: Cap[]; top?: number; color?: string; lime?: string }> = ({ caps, top = 1090, color = "#FFFFFF", lime = "#C8F53A" }) => {
  const f = useCurrentFrame();
  const cap = caps.find((c) => f >= c.from && f < c.to);
  if (!cap) return null;
  const words = cap.text.split(" ");
  const chunks: string[][] = [];
  for (let i = 0; i < words.length; i += 2) chunks.push(words.slice(i, i + 2));
  const per = (cap.to - cap.from) / chunks.length;
  const ci = Math.min(chunks.length - 1, Math.floor((f - cap.from) / per));
  const t0 = cap.from + ci * per;
  const s = interpolate(f, [t0, t0 + 5], [0.7, 1], { ...clamp, easing: Easing.bezier(0.34, 1.7, 0.64, 1) });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: top }}>
      <div style={{ display: "flex", gap: 26, scale: String(s), flexWrap: "wrap", justifyContent: "center", maxWidth: 960 }}>
        {chunks[ci].map((w, i) => (
          <span key={i} style={{ fontFamily: "Montserrat, sans-serif", fontWeight: 900, fontSize: 104, textTransform: "uppercase", letterSpacing: 1, color: cap.hi.split(" ").includes(w) ? lime : color, WebkitTextStroke: "14px #1A1418", paintOrder: "stroke fill", textShadow: "0 8px 0 #1A1418, 0 0 30px rgba(0,0,0,0.5)" }}>
            {w}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const EndTitle: React.FC<{ from: number; small: string; big: string; tag?: string }> = ({ from, small, big, tag = "BERSAMBUNG..." }) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  const a = interpolate(f, [from, from + 14], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 560, background: `rgba(10,6,20,${0.35 * a})` }}>
      <div style={{ opacity: a, scale: String(0.9 + 0.1 * a), textAlign: "center", fontFamily: "Montserrat, sans-serif", fontWeight: 900 }}>
        <div style={{ fontSize: 60, color: "#FFB3DA", letterSpacing: 10 }}>{small}</div>
        <div style={{ fontSize: 120, color: "#FFFFFF", letterSpacing: 4, WebkitTextStroke: "12px #1A1418", paintOrder: "stroke fill", lineHeight: 1 }}>{big}</div>
        <div style={{ marginTop: 24, display: "inline-block", fontFamily: "'JetBrains Mono', monospace", fontSize: 38, color: "#1A1418", background: "#C8F53A", padding: "8px 26px", borderRadius: 10 }}>{tag}</div>
      </div>
    </AbsoluteFill>
  );
};

// vignette + soft coloured light leak
export const Grade: React.FC<{ leak?: string }> = ({ leak = "rgba(255,90,170,0.10)" }) => (
  <>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(8,4,16,0.65) 100%)" }} />
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${leak} 0%, rgba(0,0,0,0) 40%)`, mixBlendMode: "screen" }} />
  </>
);

// helpers for acting
export const talkAmount = (f: number, caps: Cap[], who: string) => {
  const c = caps.find((x) => f >= x.from && f < x.to && x.who === who);
  return c ? Math.abs(Math.sin((f - c.from) * 0.75)) * (f < c.to - 6 ? 1 : 0) : 0;
};
export const blinkAt = (f: number, seed: number) => (f + seed) % 83 < 3;
