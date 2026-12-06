import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);

/**
 * WebGL backend for headless Chrome. "angle" needs a real GPU/driver; on servers, Docker, WSL, VMs and
 * GitHub runners use "swangle" (software WebGL: slower but always works).
 * Override without editing: REMOTION_GL=swangle npm run render   (or use the `:cpu` scripts)
 * If you see "Error creating WebGL context", switch to swangle first.
 */
type GL = 'angle' | 'swangle' | 'egl' | 'angle-egl' | 'swiftshader' | 'vulkan';
Config.setChromiumOpenGlRenderer((process.env.REMOTION_GL as GL | undefined) ?? 'angle');
