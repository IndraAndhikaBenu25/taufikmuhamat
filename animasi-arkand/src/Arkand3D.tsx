import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Scene} from './Scene';
import {Overlay, blurAt} from './Overlay';
import {NARASI, hasAudio, lineFrames} from './narasi';
import {sceneFrame, SLOWMO_START, smooth, range} from './timeline';

// lower the music / storm while Arkand speaks
const duck = (f: number) => {
  let d = 0;
  for (const l of NARASI) {
    if (!hasAudio(l)) continue;
    const a = l.start - 6;
    const b = l.start + lineFrames(l);
    if (f >= a - 8 && f <= b + 12) d = Math.max(d, Math.min(1, (f - (a - 8)) / 8, (b + 12 - f) / 12));
  }
  return 1 - 0.45 * d;
};

export const Arkand3D: React.FC<{withAudio?: boolean}> = ({withAudio = true}) => {
  const frame = useCurrentFrame();
  const sf = sceneFrame(frame);
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#0b0d18'}}>
      <AbsoluteFill style={{filter: `blur(${blurAt(sf).toFixed(2)}px) saturate(${(1 - 0.45 * smooth(range(frame, SLOWMO_START, SLOWMO_START + 30))).toFixed(2)}) contrast(${(1 + 0.12 * smooth(range(frame, SLOWMO_START, SLOWMO_START + 30))).toFixed(2)})`}}>
        <ThreeCanvas width={width} height={height} flat linear={false} gl={{antialias: true}} camera={{fov: 52, position: [10, 6, 25]}}>
          <Scene frame={sf} />
        </ThreeCanvas>
      </AbsoluteFill>
      <Overlay frame={frame} sf={sf} />
      {withAudio ? <Audio src={staticFile('audio.wav')} volume={(f) => duck(f)} /> : null}
      {withAudio
        ? NARASI.filter(hasAudio).map((l) => (
            <Sequence key={l.id} from={l.start} durationInFrames={lineFrames(l) + 10}>
              <Audio src={staticFile('narasi/' + l.file)} volume={1} />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
