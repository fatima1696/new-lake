import React from 'react';
import { AbsoluteFill } from 'remotion';
import { DioramaScene } from './scenes/DioramaScene';
import { Grade } from './overlays/Grade';
import { Captions } from './overlays/Captions';
import { Callouts } from './overlays/Callouts';
import { DebugHud } from './overlays/DebugHud';
import { Sfx } from './audio/Sfx';
import { C } from './config/palette';

const SHOW_DEBUG = false; // true: frame/phase/pose/velocity HUD while tuning stops in Studio

// No whip blur: the camera is calm by design (see config/stops.ts).
export const NyosVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.ink }}>
    <Grade>
      <DioramaScene />
    </Grade>
    <Callouts />
    <Captions />
    {SHOW_DEBUG ? <DebugHud /> : null}
    <Sfx />
  </AbsoluteFill>
);
