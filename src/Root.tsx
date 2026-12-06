import React from 'react';
import { Composition } from 'remotion';
import { NyosVideo } from './Video';
import { DURATION, FPS, HEIGHT, WIDTH } from './config/video';

export const RemotionRoot: React.FC = () => (
  <Composition id="LakeNyos" component={NyosVideo} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />
);
