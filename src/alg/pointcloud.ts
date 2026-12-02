import { Vec3 } from '../math/Vec3';
import { Plane } from '../struct/3d/Plane';
import { recognitionPlane } from './common';
import { distanceResult } from './queries';
import { type DistanceResult } from './result';

/** Monotone-chain convex hull of coplanar points, without a repeated end point. */
export function convexHull(points: Vec3[], normal?: Vec3): Vec3[] {
    if (points.length < 2) return points.map((p) => p.clone());
    let n = normal?.clone().normalize();
    if (!n) {
        try {
            n = recognitionPlane(points).normal;
        } catch {
            const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z);
            return sorted[0].equals(sorted[sorted.length - 1])
                ? [sorted[0].clone()]
                : [sorted[0].clone(), sorted[sorted.length - 1].clone()];
        }
    }
    if (!n.lengthSq()) throw new RangeError('Hull normal must be non-zero');
    const plane = Plane.setFromPointNormal(points[0], n);
    if (points.some((p) => Math.abs(plane.signedDistanceToPoint(p)) > 1e-8))
        throw new RangeError('Convex hull points must be coplanar');
    const u = n
            .clone()
            .cross(Math.abs(n.x) < 0.9 ? Vec3.UnitX : Vec3.UnitY)
            .normalize(),
        v = n.clone().cross(u);
    const sorted = points
        .map((p) => ({ p, x: p.dot(u), y: p.dot(v) }))
        .sort((a, b) => a.x - b.x || a.y - b.y);
    const unique = sorted.filter(
        (p, i) => !i || p.x !== sorted[i - 1].x || p.y !== sorted[i - 1].y,
    );
    if (unique.length < 2) return unique.map((p) => p.p.clone());
    const cross = (a: (typeof sorted)[0], b: (typeof sorted)[0], c: (typeof sorted)[0]) =>
        (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    const lower: typeof sorted = [],
        upper: typeof sorted = [];
    for (const p of unique) {
        while (lower.length > 1 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0)
            lower.pop();
        lower.push(p);
    }
    for (const p of [...unique].reverse()) {
        while (upper.length > 1 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0)
            upper.pop();
        upper.push(p);
    }
    lower.pop();
    upper.pop();
    return [...lower, ...upper].map((p) => p.p.clone());
}

/** Compatibility wrapper for the class historically shown in the README. */
export class ConvexHull {
    hull: Vec3[];
    constructor(points: Vec3[], options: { planeNormal?: Vec3 } = {}) {
        this.hull = convexHull(points, options.planeNormal);
    }
}

/** Exact 3D closest pair. Sweep pruning; worst-case O(n²), O(n) storage. */
export function closestPair(points: Vec3[]): DistanceResult {
    if (points.length < 2) throw new RangeError('Closest pair requires at least two points');
    if (points.some((p) => !Number.isFinite(p.x + p.y + p.z)))
        throw new RangeError('Coordinates must be finite');
    const sorted = points
        .map((p, index) => ({ p, index }))
        .sort((a, b) => a.p.x - b.p.x || a.p.y - b.p.y || a.p.z - b.p.z);
    let best = distanceResult(sorted[0].p.clone(), sorted[1].p.clone(), [
        sorted[0].index,
        sorted[1].index,
    ]);
    for (let i = 0; i < sorted.length; i++)
        for (let j = i - 1; j >= 0; j--) {
            const dx = sorted[i].p.x - sorted[j].p.x;
            if (dx * dx > best.distanceSqr) break;
            const squared = sorted[i].p.distanceToSquared(sorted[j].p);
            if (squared < best.distanceSqr)
                best = distanceResult(sorted[i].p.clone(), sorted[j].p.clone(), [
                    sorted[i].index,
                    sorted[j].index,
                ]);
            if (!best.distanceSqr) return best;
        }
    return best;
}
