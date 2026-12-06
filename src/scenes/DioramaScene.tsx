import React from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraRig } from './CameraRig';
import { Environment } from '../world/Environment';
import { Terrain } from '../world/Terrain';
import { Crater } from '../world/Crater';
import { Animals, Bottle, Cloud, Pipe, Ruler, Thermometer, Villages } from '../world/Props';
import { nightAt } from '../config/events';
import { C } from '../config/palette';

/** One persistent world. The camera flies; nothing is swapped. Every prop reads the same time `t`. */
export const DioramaScene: React.FC = () => {
  const { width, height, fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  const night = nightAt(t);
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      camera={{ fov: 34, near: 0.05, far: 400, position: [0, 6, 28] }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      style={{ backgroundColor: C.skyDayHorizon }}
    >
      <CameraRig />
      <Environment t={t} night={night} />
      <Terrain />
      <Crater t={t} />
      <Villages t={t} night={night} />
      <Animals t={t} />
      <Bottle t={t} />
      <Thermometer t={t} />
      <Pipe t={t} />
      <Ruler t={t} />
      <Cloud t={t} />
    </ThreeCanvas>
  );
};
