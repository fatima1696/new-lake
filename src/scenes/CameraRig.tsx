import React from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { TIMELINE } from '../config/stops';
import { microDrift, poseAt } from '../lib/camera';

/**
 * The only thing that moves the camera. It's a pure function of useCurrentFrame()
 * (no useFrame, no clock, no Math.random), so any frame renders identically on any worker.
 */
export const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const pose = poseAt(TIMELINE, frame);
  const d = microDrift(frame);
  camera.position.set(pose.pos[0] + d[0], pose.pos[1] + d[1], pose.pos[2] + d[2]);
  camera.up.set(0, 1, 0);
  camera.lookAt(pose.look[0], pose.look[1], pose.look[2]);
  if (pose.roll) camera.rotateZ((pose.roll * Math.PI) / 180);
  camera.fov = pose.fov;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  return null;
};
