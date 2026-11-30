import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Scene } from "./Scene";
import { DURATION, FPS, LINES } from "./timeline";
import { SpaceFilm, SPACE_DURATION } from "./Space";
import { SpaceV2, V2_DURATION } from "./v2/SpaceV2";
import { TemplateEpisode, TEMPLATE_DURATION } from "./template/Template";
import { BunkerFilm, BUNKER_DURATION } from "./bunker/Bunker";
import { StrandedFilm, STRANDED_DURATION } from "./stranded/Stranded";
import { FullEpisode, FULL_DURATION } from "./escape/Escape";
import { TerdamparRevisi, REVISI_DURATION } from "./revisi/Revisi";

export const MyComposition = () => {
  return (
    <>
      <Composition id="WarungKopi3D" component={MyComponent} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
      <Composition id="Antariksa" component={SpaceFilm} durationInFrames={SPACE_DURATION} fps={FPS} width={1080} height={1920} />
      <Composition id="TerdamparRevisi" component={TerdamparRevisi} durationInFrames={REVISI_DURATION} fps={FPS} width={1080} height={1920} />
      <Composition id="TerdamparFull" component={FullEpisode} durationInFrames={FULL_DURATION} fps={FPS} width={1080} height={1920} />
      <Composition id="TerdamparPart1" component={StrandedFilm} durationInFrames={STRANDED_DURATION} fps={FPS} width={1080} height={1920} />
      <Composition id="BertahanPart1" component={BunkerFilm} durationInFrames={BUNKER_DURATION} fps={FPS} width={1080} height={1920} />
      <Composition id="Template" component={TemplateEpisode} durationInFrames={TEMPLATE_DURATION} fps={FPS} width={1080} height={1920} />
      <Composition id="AntariksaV2" component={SpaceV2} durationInFrames={V2_DURATION} fps={FPS} width={1080} height={1920} />
    </>
  );
};

// Caption: white bold words, one highlighted on a yellow tag (like the reference)
export const Caption: React.FC<{ lines?: typeof LINES; top?: number }> = ({ lines = LINES, top = 1400 }) => {
  const frame = useCurrentFrame();
  const line = lines.find((l) => frame >= l.from && frame < l.to);
  if (!line) return null;
  const words = line.text.split(" ");
  const hiWords = line.hi.split(" ");
  const hiStart = words.length - hiWords.length;
  const isHi = (i: number) => words.slice(i, i + hiWords.length).join(" ") === line.hi || (i >= hiStart && words.slice(hiStart).join(" ") === line.hi);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: top }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 22px", maxWidth: 900 }}>
        {words.map((w, i) => {
          const at = line.from + i * 3;
          const hi = isHi(i);
          return (
            <span
              key={i}
              style={{
                fontFamily: "'DejaVu Sans', Arial, sans-serif",
                fontWeight: 900,
                fontSize: 76,
                lineHeight: 1.25,
                color: hi ? "#2A1A10" : "#FFFFFF",
                background: hi ? "#FFD95A" : "transparent",
                borderRadius: 16,
                padding: hi ? "0 16px" : 0,
                textShadow: hi ? "none" : "0 5px 0 #2A1A10, 0 0 18px rgba(0,0,0,0.45)",
                WebkitTextStroke: hi ? "0" : "3px #2A1A10",
                opacity: interpolate(frame, [at, at + 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                scale: interpolate(frame, [at, at + 6], [0.6, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.bezier(0.34, 1.56, 0.64, 1),
                }),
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

export const MyComponent: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#E9E4DA" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 50, position: [0, 2, 7], near: 0.1, far: 100 }}>
        <Scene />
      </ThreeCanvas>
      <Caption />
      <Audio src={staticFile("audio.wav")} />
    </AbsoluteFill>
  );
};
