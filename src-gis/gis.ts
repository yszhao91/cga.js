import { Vec3 } from '../src/math/Vec3';
export const wgs84Radii = new Vec3(6378137, 6378137, 6356752.3142451793);
export const wgs84RadiiSquared = wgs84Radii.clone().multiply(wgs84Radii);
export const wgs84OneOverRadii = new Vec3(1 / wgs84Radii.x, 1 / wgs84Radii.y, 1 / wgs84Radii.z);
export const wgs84OneOverRadiiSquared = new Vec3(
    1 / wgs84RadiiSquared.x,
    1 / wgs84RadiiSquared.y,
    1 / wgs84RadiiSquared.z,
);
