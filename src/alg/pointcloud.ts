import { Vec3 } from '../math/Vec3';
import { Plane } from '../struct/3d/Plane';
import { recognitionPlane } from './common';
import { distanceResult } from './queries';
import type { DistanceResult } from './result';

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

/** 3D closest pair, divide-and-conquer with a packed YZ strip grid: O(n log n). */
export function closestPair(points: Vec3[]): DistanceResult {
    if (points.length < 2) throw new RangeError('Closest pair requires at least two points');
    if (points.some((p) => ![p.x, p.y, p.z].every(Number.isFinite)))
        throw new RangeError('Coordinates must be finite');
    const sorted = points
        .map((p, index) => ({ p, index }))
        .sort((a, b) => a.p.x - b.p.x || a.p.y - b.p.y || a.p.z - b.p.z);
    type Entry = (typeof sorted)[number];
    type Pair = { a: Entry; b: Entry; distance: number };
    const pair = (a: Entry, b: Entry): Pair => ({ a, b, distance: a.p.distanceTo(b.p) });
    const solve = (values: Entry[]): Pair => {
        if (values.length <= 16) {
            let best = pair(values[0], values[1]);
            for (let i = 0; i < values.length; i++)
                for (let j = 0; j < i; j++) {
                    const candidate = pair(values[i], values[j]);
                    if (candidate.distance < best.distance) best = candidate;
                }
            return best;
        }
        const mid = Math.floor(values.length / 2),
            x = values[mid].p.x,
            left = solve(values.slice(0, mid)),
            right = solve(values.slice(mid));
        let best = left.distance <= right.distance ? left : right;
        if (!best.distance) return best;
        const cell = best.distance,
            grid = new Map<string, Entry[]>();
        for (const value of values) {
            if (Math.abs(value.p.x - x) > cell) continue;
            const y = Math.floor(value.p.y / cell),
                z = Math.floor(value.p.z / cell);
            for (let dy = -1; dy <= 1; dy++)
                for (let dz = -1; dz <= 1; dz++)
                    for (const other of grid.get(`${y + dy},${z + dz}`) ?? []) {
                        const candidate = pair(value, other);
                        if (candidate.distance < best.distance) best = candidate;
                    }
            if (!best.distance) return best;
            const key = `${y},${z}`,
                bucket = grid.get(key);
            if (bucket) bucket.push(value);
            else grid.set(key, [value]);
        }
        return best;
    };
    const best = solve(sorted);
    return distanceResult(best.a.p.clone(), best.b.p.clone(), [best.a.index, best.b.index]);
}

export interface ConvexHull3DResult {
    dimension: 0 | 1 | 2 | 3;
    vertices: Vec3[];
    faces: number[][];
}
/** Incremental outward oriented 3D hull. Degenerate inputs report their affine dimension. */
export function convexHull3D(points: readonly Vec3[], tolerance = 1e-10): ConvexHull3DResult {
    if (
        !Number.isFinite(tolerance) ||
        tolerance < 0 ||
        points.some((p) => ![p.x, p.y, p.z].every(Number.isFinite))
    )
        throw new RangeError('Invalid hull input');
    const unique = [...new Map(points.map((p) => [`${p.x},${p.y},${p.z}`, p.clone()])).values()];
    if (unique.length < 2) return { dimension: 0, vertices: unique, faces: [] };
    const min = unique.reduce(
            (a, b) => new Vec3(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.min(a.z, b.z)),
        ),
        max = unique.reduce(
            (a, b) => new Vec3(Math.max(a.x, b.x), Math.max(a.y, b.y), Math.max(a.z, b.z)),
        ),
        eps = tolerance * max.distanceTo(min);
    const a = 0;
    let b = 1;
    for (let i = 2; i < unique.length; i++)
        if (unique[a].distanceToSquared(unique[i]) > unique[a].distanceToSquared(unique[b])) b = i;
    const axis = unique[b].clone().sub(unique[a]).normalize();
    let c = -1,
        far = eps;
    for (let i = 0; i < unique.length; i++) {
        const d = unique[i].clone().sub(unique[a]).cross(axis).length();
        if (d > far) {
            far = d;
            c = i;
        }
    }
    if (c < 0) {
        const ordered = [...unique].sort((p, q) => p.dot(axis) - q.dot(axis));
        return { dimension: 1, vertices: [ordered[0], ordered.at(-1)!], faces: [] };
    }
    const normal = unique[b]
        .clone()
        .sub(unique[a])
        .cross(unique[c].clone().sub(unique[a]))
        .normalize();
    let d = -1;
    far = eps;
    for (let i = 0; i < unique.length; i++) {
        const distance = Math.abs(unique[i].clone().sub(unique[a]).dot(normal));
        if (distance > far) {
            far = distance;
            d = i;
        }
    }
    if (d < 0) {
        const vertices = convexHull(unique, normal);
        return {
            dimension: 2,
            vertices,
            faces: Array.from({ length: Math.max(0, vertices.length - 2) }, (_, i) => [
                0,
                i + 1,
                i + 2,
            ]),
        };
    }
    const inside = unique[a]
        .clone()
        .add(unique[b])
        .add(unique[c])
        .add(unique[d])
        .multiplyScalar(0.25);
    const orient = (face: number[]) => {
        const [p, q, r] = face.map((i) => unique[i]);
        if (q.clone().sub(p).cross(r.clone().sub(p)).dot(inside.clone().sub(p)) > 0)
            [face[1], face[2]] = [face[2], face[1]];
        return face;
    };
    let faces = [
        [a, b, c],
        [a, d, b],
        [a, c, d],
        [b, d, c],
    ].map(orient);
    for (let i = 0; i < unique.length; i++) {
        if ([a, b, c, d].includes(i)) continue;
        const visible = new Set(
            faces.filter((face) => {
                const [p, q, r] = face.map((j) => unique[j]),
                    n = q.clone().sub(p).cross(r.clone().sub(p)).normalize();
                return n.dot(unique[i].clone().sub(p)) > eps;
            }),
        );
        if (!visible.size) continue;
        const edges = new Map<string, [number, number]>();
        for (const face of visible)
            for (let j = 0; j < 3; j++) {
                const x = face[j],
                    y = face[(j + 1) % 3],
                    key = x < y ? `${x},${y}` : `${y},${x}`;
                if (edges.has(key)) edges.delete(key);
                else edges.set(key, [x, y]);
            }
        faces = faces.filter((face) => !visible.has(face));
        for (const [x, y] of edges.values()) faces.push(orient([x, y, i]));
    }
    const used = [...new Set(faces.flat())],
        lookup = new Map(used.map((value, index) => [value, index]));
    return {
        dimension: 3,
        vertices: used.map((i) => unique[i]),
        faces: faces.map((face) => face.map((i) => lookup.get(i)!)),
    };
}
