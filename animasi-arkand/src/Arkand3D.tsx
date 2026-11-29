import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Scene} from './Scene';
import {Overlay} from './Overlay';

export const Arkand3D: React.FC<{withAudio?: boolean}> = ({withAudio = true}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#0b0d18'}}>
      <ThreeCanvas width={width} height={height} flat linear={false} gl={{antialias: true}} camera={{fov: 52, position: [10, 6, 25]}}>
        <Scene frame={frame} />
      </ThreeCanvas>
      <Overlay frame={frame} />
      {withAudio ? <Audio src={staticFile('audio.wav')} /> : null}
    </AbsoluteFill>
  );
};
