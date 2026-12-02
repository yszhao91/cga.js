import { Vec3 } from '../../src/math/Vec3';
import { Cartographic } from '../core/Cartographic';

/** Earth centered, Earth fixed frame: X at 0°E, Y at 90°E, Z north. */
export class Ellipsoid {
    static readonly WGS84 = Object.freeze(new Ellipsoid(6378137, 6378137, 6356752.3142451793));
    static readonly UNIT_SPHERE = Object.freeze(new Ellipsoid(1, 1, 1));
    constructor(
        public readonly x: number,
        public readonly y: number,
        public readonly z: number,
    ) {
        if (![x, y, z].every((v) => Number.isFinite(v) && v > 0))
            throw new RangeError('Radii must be positive and finite');
    }
    get radii() {
        return new Vec3(this.x, this.y, this.z);
    }
    get radiiSquared() {
        return new Vec3(this.x ** 2, this.y ** 2, this.z ** 2);
    }
    get maximumRadius() {
        return Math.max(this.x, this.y, this.z);
    }
    get minimumRadius() {
        return Math.min(this.x, this.y, this.z);
    }
    geodeticSurfaceNormal(p: Vec3, result = new Vec3()) {
        return result.set(p.x / this.x ** 2, p.y / this.y ** 2, p.z / this.z ** 2).normalize();
    }
    cartographicToCartesian(c: Cartographic, result = new Vec3()) {
        c.validate();
        const cos = Math.cos(c.latitude),
            n = new Vec3(
                cos * Math.cos(c.longitude),
                cos * Math.sin(c.longitude),
                Math.sin(c.latitude),
            );
        const k = n.clone().multiply(this.radiiSquared),
            gamma = Math.sqrt(n.dot(k));
        return result.copy(k).divideScalar(gamma).add(n.multiplyScalar(c.height));
    }
    scaleToGeodeticSurface(p: Vec3, result = new Vec3()): Vec3 | undefined {
        if (![p.x, p.y, p.z].every(Number.isFinite))
            throw new RangeError('Coordinates must be finite');
        if (p.lengthSq() === 0) return undefined;
        const r = [this.x ** 2, this.y ** 2, this.z ** 2],
            v = [p.x, p.y, p.z];
        const f = (lambda: number) =>
            v.reduce((sum, x, i) => sum + (r[i] * x * x) / (r[i] + lambda) ** 2, 0) - 1;
        let lo = 0,
            hi = 0;
        if (f(0) > 0) {
            hi = this.maximumRadius * p.length();
            while (f(hi) > 0) hi *= 2;
        } else {
            lo = -Math.min(...r.filter((_, i) => v[i] !== 0)) * (1 - Number.EPSILON);
        }
        for (let i = 0; i < 150; i++) {
            const mid = lo + (hi - lo) / 2;
            if (f(mid) > 0) lo = mid;
            else hi = mid;
            if (hi - lo <= Math.max(1, Math.abs(mid)) * 1e-15) break;
        }
        const lambda = lo + (hi - lo) / 2;
        return result.set(
            (p.x * r[0]) / (r[0] + lambda),
            (p.y * r[1]) / (r[1] + lambda),
            (p.z * r[2]) / (r[2] + lambda),
        );
    }
    cartesianToCartographic(p: Vec3, result = new Cartographic()): Cartographic | undefined {
        const surface = this.scaleToGeodeticSurface(p);
        if (!surface) return undefined;
        const n = this.geodeticSurfaceNormal(surface),
            h = p.clone().sub(surface);
        return Cartographic.fromRadians(
            Math.atan2(n.y, n.x),
            Math.atan2(n.z, Math.hypot(n.x, n.y)),
            Math.sign(h.dot(p)) * h.length(),
            result,
        );
    }
}
