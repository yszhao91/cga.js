import cga from './cga.glsl?raw';
import common from './common.glsl?raw';
import noise0 from './noise/cellular2D.glsl?raw';
import noise1 from './noise/cellular2x2.glsl?raw';
import noise2 from './noise/cellular2x2x2.glsl?raw';
import noise3 from './noise/cellular3D.glsl?raw';
import noise4 from './noise/classicnoise2D.glsl?raw';
import noise5 from './noise/classicnoise3D.glsl?raw';
import noise6 from './noise/classicnoise4D.glsl?raw';
import noise7 from './noise/noise2D.glsl?raw';
import noise8 from './noise/noise3D.glsl?raw';
import noise9 from './noise/noise3Dgrad.glsl?raw';
import noise10 from './noise/noise4D.glsl?raw';
import noise11 from './noise/psrdnoise2D.glsl?raw';
export const shaders = {
    cga,
    common,
    noise: {
        cellular2D: noise0,
        cellular2x2: noise1,
        cellular2x2x2: noise2,
        cellular3D: noise3,
        classicnoise2D: noise4,
        classicnoise3D: noise5,
        classicnoise4D: noise6,
        noise2D: noise7,
        noise3D: noise8,
        noise3Dgrad: noise9,
        noise4D: noise10,
        psrdnoise2D: noise11,
    },
} as const;
