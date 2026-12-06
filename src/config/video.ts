import { DURATION_S } from './script';

export const FPS = 30;
export const WIDTH = 720; // 9:16. Render at --scale=1.5 for 1080x1920.
export const HEIGHT = 1280;
export { DURATION_S };
export const DURATION = Math.round(DURATION_S * FPS);
export const sec = (s: number): number => Math.round(s * FPS);
