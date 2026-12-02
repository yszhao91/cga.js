import { type Vec3, v3 } from '../math/Vec3';
import type { Box } from '../struct/3d/Box';
import type { Plane } from '../struct/3d/Plane';
import type { Triangle } from '../struct/3d/Triangle';
import type { DistanceResult } from './result';

/** Squared distances are always measured from the returned witnesses. */
export function distanceResult(
    a: Vec3,
    b: Vec3,
    parameters: DistanceResult['parameters'] = [0, 0],
): DistanceResult {
    const distanceSqr = a.distanceToSquared(b);
    return { distance: Math.sqrt(distanceSqr), distanceSqr, closests: [a, b], parameters };
}

/** Exact piecewise-quadratic minimization against an axis-aligned box. */
export function linearBox(
    origin: Vec3,
    direction: Vec3,
    min: number,
    max: number,
    box: Box,
): DistanceResult {
    if (box.isEmpty()) throw new RangeError('Cannot query an empty box');
    const breaks = [min, max];
    for (const axis of ['x', 'y', 'z'] as const)
        if (direction[axis] !== 0) {
            for (const bound of [box.min[axis], box.max[axis]]) {
                const t = (bound - origin[axis]) / direction[axis];
                if (t > min && t < max) breaks.push(t);
            }
        }
    breaks.sort((a, b) => a - b);
    let best: DistanceResult | undefined;
    const consider = (t: number) => {
        if (!Number.isFinite(t)) return;
        const point = origin.clone().add(direction.clone().multiplyScalar(t));
        const result = distanceResult(point, point.clone().clamp(box.min, box.max), [t, 0]);
        if (!best || result.distanceSqr < best.distanceSqr) best = result;
    };
    for (const t of breaks) consider(t);
    for (let i = 0; i + 1 < breaks.length; i++) {
        const lo = breaks[i],
            hi = breaks[i + 1];
        const sample = !Number.isFinite(lo)
            ? !Number.isFinite(hi)
                ? 0
                : hi - 1
            : !Number.isFinite(hi)
              ? lo + 1
              : (lo + hi) / 2;
        let a = 0,
            b = 0;
        for (const axis of ['x', 'y', 'z'] as const) {
            const value = origin[axis] + sample * direction[axis];
            const bound =
                value < box.min[axis]
                    ? box.min[axis]
                    : value > box.max[axis]
                      ? box.max[axis]
                      : undefined;
            if (bound !== undefined) {
                a += direction[axis] * direction[axis];
                b += direction[axis] * (origin[axis] - bound);
            }
        }
        consider(a ? Math.max(lo, Math.min(hi, -b / a)) : sample);
    }
    return best!;
}

export function reverseDistance(result: DistanceResult): DistanceResult {
    return {
        ...result,
        closests: [result.closests[1], result.closests[0]],
        parameters: [result.parameters[1], result.parameters[0]],
    };
}

/** Minimize |p+s*u-q-t*v| on a rectangle, including unbounded domains. */
export function linearDistance(
    p: Vec3,
    u: Vec3,
    smin: number,
    smax: number,
    q: Vec3,
    v: Vec3,
    tmin: number,
    tmax: number,
): DistanceResult {
    const w = p.clone().sub(q);
    const a = u.lengthSq(),
        b = u.dot(v),
        c = v.lengthSq();
    const d = u.dot(w),
        e = v.dot(w);
    const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
    let best: DistanceResult | undefined;
    const consider = (s: number, t: number) => {
        const result = distanceResult(
            p.clone().add(u.clone().multiplyScalar(s)),
            q.clone().add(v.clone().multiplyScalar(t)),
            [s, t],
        );
        if (!best || result.distanceSqr! < best.distanceSqr!) best = result;
    };
    if (a === 0)
        return distanceResult(
            p.clone(),
            q.clone().add(v.clone().multiplyScalar(c ? clamp(e / c, tmin, tmax) : 0)),
            [0, c ? clamp(e / c, tmin, tmax) : 0],
        );
    if (c === 0) return reverseDistance(linearDistance(q, v, tmin, tmax, p, u, smin, smax));
    // A cross product avoids the cancellation in a*c-b*b for nearly parallel lines.
    const cross = u.clone().cross(v),
        det = cross.lengthSq();
    if (det > 0) {
        const s = v.clone().cross(w).dot(cross) / det;
        const t = u.clone().cross(w).dot(cross) / det;
        if (s >= smin && s <= smax && t >= tmin && t <= tmax) consider(s, t);
    }
    for (const s of [smin, smax])
        if (Number.isFinite(s)) consider(s, clamp((b * s + e) / c, tmin, tmax));
    for (const t of [tmin, tmax])
        if (Number.isFinite(t)) consider(clamp((b * t - d) / a, smin, smax), t);
    if (!best) {
        const t = clamp(0, tmin, tmax);
        const s = clamp((b * t - d) / a, smin, smax);
        consider(s, clamp((b * s + e) / c, tmin, tmax));
    }
    return best!;
}

export function pointTriangle(point: Vec3, triangle: Triangle): DistanceResult {
    const a: Vec3 = triangle[0],
        b: Vec3 = triangle[1],
        c: Vec3 = triangle[2];
    const ab = b.clone().sub(a),
        ac = c.clone().sub(a),
        n = ab.clone().cross(ac);
    const n2 = n.lengthSq(),
        ap = point.clone().sub(a);
    if (n2 > 0) {
        const t1 = ap.clone().cross(ac).dot(n) / n2;
        const t2 = ab.clone().cross(ap).dot(n) / n2;
        if (t1 >= 0 && t2 >= 0 && t1 + t2 <= 1) {
            const weights = [1 - t1 - t2, t1, t2];
            return {
                ...distanceResult(
                    point.clone(),
                    a.clone().add(ab.multiplyScalar(t1)).add(ac.multiplyScalar(t2)),
                    [0, weights],
                ),
                triangleParameters: weights,
            };
        }
    }
    let best: DistanceResult | undefined;
    for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        const result = linearDistance(
            point,
            v3(),
            0,
            0,
            triangle[i],
            triangle[j].clone().sub(triangle[i]),
            0,
            1,
        );
        if (!best || result.distanceSqr! < best.distanceSqr!) {
            const weights = [0, 0, 0];
            weights[i] = 1 - (result.parameters![1] as number);
            weights[j] = result.parameters![1] as number;
            result.triangleParameters = weights;
            result.parameters = [0, weights];
            best = result;
        }
    }
    return best!;
}

export function linearTriangle(
    origin: Vec3,
    direction: Vec3,
    min: number,
    max: number,
    triangle: Triangle,
): DistanceResult {
    const normal = triangle[1].clone().sub(triangle[0]).cross(triangle[2].clone().sub(triangle[0]));
    const denominator = normal.dot(direction);
    if (denominator !== 0) {
        const t = normal.dot(triangle[0].clone().sub(origin)) / denominator;
        if (t >= min && t <= max) {
            const point = origin.clone().add(direction.clone().multiplyScalar(t));
            const hit = pointTriangle(point, triangle);
            // Test barycentrics rather than an absolute distance tolerance.
            const ap = point.clone().sub(triangle[0]);
            const b =
                ap.clone().cross(triangle[2].clone().sub(triangle[0])).dot(normal) /
                normal.lengthSq();
            const c =
                triangle[1].clone().sub(triangle[0]).cross(ap).dot(normal) / normal.lengthSq();
            if (b >= 0 && c >= 0 && b + c <= 1)
                return {
                    ...distanceResult(point, point.clone(), [t, hit.triangleParameters!]),
                    triangleParameters: hit.triangleParameters,
                };
        }
    }
    let best: DistanceResult | undefined;
    for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        const result = linearDistance(
            origin,
            direction,
            min,
            max,
            triangle[i],
            triangle[j].clone().sub(triangle[i]),
            0,
            1,
        );
        if (!best || result.distanceSqr! < best.distanceSqr!) {
            const weights = [0, 0, 0];
            weights[i] = 1 - (result.parameters![1] as number);
            weights[j] = result.parameters![1] as number;
            result.triangleParameters = weights;
            result.parameters![1] = weights;
            best = result;
        }
    }
    for (const t of direction.lengthSq() === 0 ? [0] : [min, max])
        if (Number.isFinite(t)) {
            const result = pointTriangle(
                origin.clone().add(direction.clone().multiplyScalar(t)),
                triangle,
            );
            if (result.distanceSqr! < best!.distanceSqr!) {
                result.parameters![0] = t;
                best = result;
            }
        }
    return best!;
}

export function linearPlane(
    origin: Vec3,
    direction: Vec3,
    min: number,
    max: number,
    plane: Plane,
): DistanceResult {
    const denominator = plane.normal.dot(direction);
    const t =
        denominator === 0
            ? Math.max(min, Math.min(max, 0))
            : Math.max(min, Math.min(max, -(plane.normal.dot(origin) + plane.w) / denominator));
    const result = origin.clone().add(direction.clone().multiplyScalar(t)).distancePlane(plane);
    result.parameters = [t, 0];
    return result;
}

/** Distance between closed balls swept along the two witness sets. */
export function roundedDistance(
    axis: DistanceResult,
    radiusA: number,
    radiusB: number,
): DistanceResult {
    if (radiusA < 0 || radiusB < 0 || !Number.isFinite(radiusA + radiusB))
        throw new RangeError('Radii must be finite and non-negative');
    const a: Vec3 = axis.closests![0],
        b: Vec3 = axis.closests![1];
    const length = a.distanceTo(b),
        signedDistance = length - radiusA - radiusB;
    const direction = length
        ? b
              .clone()
              .sub(a)
              .multiplyScalar(1 / length)
        : v3(1, 0, 0);
    const first = a.clone().add(direction.clone().multiplyScalar(Math.min(radiusA, length)));
    const second =
        signedDistance <= 0 ? first.clone() : b.clone().sub(direction.multiplyScalar(radiusB));
    return {
        ...axis,
        ...distanceResult(first, second, axis.parameters),
        signedDistance,
        interior: signedDistance < 0,
    };
}

export function polylineDistance(
    points: Vec3[],
    query: (a: Vec3, b: Vec3) => DistanceResult,
): DistanceResult {
    if (!points.length) throw new RangeError('A polyline requires at least one point');
    let best: DistanceResult | undefined;
    for (let i = 0; i < Math.max(1, points.length - 1); i++) {
        const result = query(points[i], points[Math.min(i + 1, points.length - 1)]);
        if (!best || result.distanceSqr! < best.distanceSqr!) {
            result.segmentIndex = i;
            best = result;
        }
    }
    return best!;
}
