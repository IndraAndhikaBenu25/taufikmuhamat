import React from 'react';
import {Composition} from 'remotion';
import {Arkand3D} from './Arkand3D';
import {DURATION, FPS, HEIGHT, WIDTH} from './timeline';

export const Root: React.FC = () => (
  <>
    <Composition id="Arkand" component={Arkand3D} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{withAudio: true}} />
  </>
);
