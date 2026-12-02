import { Vec3 } from '../math/Vec3';
import { Segment } from '../struct/3d/Segment';
import { Triangle } from '../struct/3d/Triangle';
import type { Circle } from '../struct/3d/Circle';
import type { Disk } from '../struct/3d/Disk';
import type { Plane } from '../struct/3d/Plane';
import type { GeometryQuery } from '../struct/3d/GeometryQuery';
import type { DistanceResult } from './result';
import { distanceResult, reverseDistance, roundedDistance } from './queries';
import { triangulation } from './trianglution';
type Geometry = GeometryQuery<any>;
const TAU = 2 * Math.PI;
const bestOf = (results: DistanceResult[]) =>
    results.reduce((a, b) => (a.distanceSqr <= b.distanceSqr ? a : b));

/** Roots on a finite interval, isolated using derivative roots (degree <= 4). */
function roots(coefficients: number[], lo: number, hi: number): number[] {
    let scale = Math.max(...coefficients.map(Math.abs));
    if (!scale) return [];
    let c = coefficients.map((v) => v / scale);
    while (c.length > 1 && Math.abs(c.at(-1)!) < 1e-15) c.pop();
    if (c.length === 1) return [];
    if (c.length === 2) {
        const x = -c[0] / c[1];
        return x >= lo && x <= hi ? [x] : [];
    }
    const evalAt = (x: number) => c.reduceRight((sum, value) => sum * x + value, 0),
        turns = roots(
            c.slice(1).map((v, i) => v * (i + 1)),
            lo,
            hi,
        ),
        cuts = [lo, ...turns, hi],
        result = cuts.filter((x) => Math.abs(evalAt(x)) < 1e-13);
    for (let i = 0; i + 1 < cuts.length; i++) {
        let a = cuts[i],
            b = cuts[i + 1],
            fa = evalAt(a),
            fb = evalAt(b);
        if (fa * fb >= 0) continue;
        for (let j = 0; j < 70; j++) {
            const mid = (a + b) / 2,
                f = evalAt(mid);
            if (fa * f <= 0) {
                b = mid;
                fb = f;
            } else {
                a = mid;
                fa = f;
            }
        }
        result.push((a + b) / 2);
    }
    return result;
}
function multiply(a: number[], b: number[]) {
    const result = Array(a.length + b.length - 1).fill(0) as number[];
    a.forEach((x, i) => b.forEach((y, j) => (result[i + j] += x * y)));
    return result;
}

/** Global line/ray/segment-to-arc minimization via a quartic and endpoint candidates. */
export function linearCircle(
    origin: Vec3,
    direction: Vec3,
    min: number,
    max: number,
    circle: Circle,
): DistanceResult {
    const a = direction.lengthSq();
    if (!a) return reverseDistance(circle.distancePoint(origin));
    const center = circle.center.clone().sub(origin).dot(direction) / a,
        half = circle.radius / Math.sqrt(a);
    const lo = Math.max(min, center - half),
        hi = Math.min(max, center + half);
    const evaluate = (t: number) => {
        const p = origin.clone().add(direction.clone().multiplyScalar(t)),
            r = reverseDistance(circle.distancePoint(p));
        r.parameters[0] = t;
        return r;
    };
    if (lo >= hi) return evaluate(Math.max(min, Math.min(max, center)));
    const middle = (lo + hi) / 2,
        width = (hi - lo) / 2,
        u = direction.clone().multiplyScalar(width),
        w = origin.clone().add(direction.clone().multiplyScalar(middle)).sub(circle.center),
        n = circle.normal;
    const aa = u.lengthSq(),
        b = w.dot(u),
        cc = aa - u.dot(n) ** 2,
        d = w.dot(u) - w.dot(n) * u.dot(n),
        e = w.lengthSq() - w.dot(n) ** 2;
    const polynomial = multiply([b * b, 2 * aa * b, aa * aa], [e, 2 * d, cc]),
        right = multiply([d, cc], [d, cc]);
    right.forEach((value, i) => (polynomial[i] -= circle.radius ** 2 * value));
    const candidates = [lo, hi, ...roots(polynomial, -1, 1).map((t) => middle + width * t)];
    if (cc > 0) candidates.push(Math.max(lo, Math.min(hi, middle - (width * d) / cc)));
    for (const angle of [circle.startAngle, circle.startAngle + circle.lengthAngle]) {
        const p = circle.pointAt(angle),
            t = p.clone().sub(origin).dot(direction) / a;
        candidates.push(Math.max(min, Math.min(max, t)));
    }
    return bestOf(candidates.map(evaluate));
}

/** Convex differentiable squared distance along a linear primitive. */
export function linearDisk(
    origin: Vec3,
    direction: Vec3,
    min: number,
    max: number,
    disk: Disk,
): DistanceResult {
    const a = direction.lengthSq();
    if (!a) return reverseDistance(disk.distancePoint(origin));
    const center = disk.center.clone().sub(origin).dot(direction) / a,
        half = disk.radius / Math.sqrt(a);
    let lo = Math.max(min, Math.min(max, center - half)),
        hi = Math.max(min, Math.min(max, center + half));
    const evaluate = (t: number) => {
        const p = origin.clone().add(direction.clone().multiplyScalar(t)),
            r = reverseDistance(disk.distancePoint(p));
        r.parameters[0] = t;
        return r;
    };
    for (let i = 0; i < 90; i++) {
        const mid = lo + (hi - lo) / 2,
            r = evaluate(mid),
            derivative = r.closests[0].clone().sub(r.closests[1]).dot(direction);
        if (derivative > 0) hi = mid;
        else lo = mid;
    }
    return bestOf([evaluate(lo), evaluate(hi)]);
}
function curvePlane(curve: Circle | Disk, plane: Plane): DistanceResult {
    const n = plane.normal.clone().normalize(),
        signed = plane.signedDistanceToPoint(curve.center),
        projection = n.clone().sub(curve.normal.clone().multiplyScalar(n.dot(curve.normal)));
    if (curve.kind === 'Disk') {
        const p = curve.center.clone(),
            length = projection.length();
        if (length)
            p.add(
                projection.multiplyScalar(
                    -Math.max(-curve.radius * length, Math.min(curve.radius * length, signed)) /
                        (length * length),
                ),
            );
        return distanceResult(p, p.clone().projectOnPlane(plane));
    }
    const circle = curve as Circle,
        [u, v] = circle.basis(),
        a = circle.radius * u.dot(n),
        b = circle.radius * v.dot(n),
        m = Math.hypot(a, b),
        phase = Math.atan2(b, a),
        angles = [
            circle.startAngle,
            circle.startAngle + circle.lengthAngle,
            phase,
            phase + Math.PI,
        ];
    if (m && Math.abs(signed) <= m) {
        const theta = Math.acos(Math.max(-1, Math.min(1, -signed / m)));
        angles.push(phase + theta, phase - theta);
    }
    return bestOf(
        angles
            .filter((angle) => circle.containsAngle(angle))
            .map((angle) => {
                const p = circle.pointAt(angle);
                return distanceResult(p, p.clone().projectOnPlane(plane), [angle, 0]);
            }),
    );
}
function decomposed(other: Geometry): Triangle[] | Segment[] | undefined {
    if (other.kind === 'Shape') {
        const shape = other as any,
            points = [shape.array, ...shape.holes].flat() as Vec3[],
            ids = shape.triangulate() as number[];
        return Array.from(
            { length: ids.length / 3 },
            (_, i) =>
                new Triangle(points[ids[i * 3]], points[ids[i * 3 + 1]], points[ids[i * 3 + 2]]),
        );
    }
    if (other.kind === 'Polyline') {
        const points = (other as any).array as Vec3[];
        if (points.length < 2) throw new RangeError('Polyline needs two points');
        return points.slice(1).map((p, i) => new Segment(points[i], p));
    }
    if (other.kind === 'Polygon') {
        const points = (other as any).array as Vec3[],
            ids = triangulation(points);
        if (!ids.length) throw new RangeError('Polygon needs a nondegenerate contour');
        return Array.from(
            { length: ids.length / 3 },
            (_, i) =>
                new Triangle(points[ids[i * 3]], points[ids[i * 3 + 1]], points[ids[i * 3 + 2]]),
        );
    }
    return undefined;
}
function chordDistance(a: Vec3, b: Vec3, other: Geometry): DistanceResult {
    const direction = b.clone().sub(a);
    if (other.kind === 'Circle') return linearCircle(a, direction, 0, 1, other as Circle);
    if (other.kind === 'Disk') return linearDisk(a, direction, 0, 1, other as Disk);
    const segment = new Segment(a, b),
        method = (other as any).distanceSegment;
    if (typeof method === 'function') return reverseDistance(method.call(other, segment));
    const fn = (segment as any)['distance' + other.kind];
    if (typeof fn === 'function') return fn.call(segment, other);
    throw new RangeError(`Unsupported chord query: ${other.kind}`);
}
export interface CurvedQueryOptions {
    tolerance?: number;
    maximumIterations?: number;
}
/** Certified adaptive arc/chord bounds. errorBound is an absolute distance bound. */
export function circleDistance(
    circle: Circle,
    other: Geometry,
    options: CurvedQueryOptions = {},
): DistanceResult {
    const pieces = decomposed(other);
    if (pieces) return bestOf(pieces.map((piece) => circleDistance(circle, piece, options)));
    if (other.kind === 'Point') return circle.distancePoint(other as Vec3);
    if (other.kind === 'Plane') return curvePlane(circle, other as Plane);
    if (other.kind === 'Sphere')
        return roundedDistance(
            circle.distancePoint((other as any).center),
            0,
            (other as any).radius,
        );
    if (other.kind === 'Capsule')
        return roundedDistance(
            circleDistance(circle, new Segment((other as any).p0, (other as any).p1), options),
            0,
            (other as any).radius,
        );
    if (['Line', 'Ray', 'Segment'].includes(other.kind)) {
        const linear = other as any;
        return reverseDistance(
            linearCircle(
                linear.origin ?? linear.p0,
                other.kind === 'Segment' ? linear.p1.clone().sub(linear.p0) : linear.direction,
                other.kind === 'Line' ? -Infinity : 0,
                other.kind === 'Segment' ? 1 : Infinity,
                circle,
            ),
        );
    }
    const tolerance = options.tolerance ?? 1e-8 * Math.max(1, circle.radius),
        maximum = options.maximumIterations ?? 100000;
    if (
        !Number.isFinite(tolerance) ||
        tolerance <= 0 ||
        !Number.isSafeInteger(maximum) ||
        maximum < 1
    )
        throw new RangeError('Invalid curved query options');
    const evaluate = (angle: number) => {
        const p = circle.pointAt(angle),
            r = reverseDistance(other.distancePoint(p));
        r.parameters[0] = angle;
        return r;
    };
    let best = evaluate(circle.startAngle);
    if (!circle.radius || !circle.lengthAngle) return { ...best, errorBound: 0, iterations: 0 };
    type Interval = { lo: number; hi: number; lower: number };
    const heap: Interval[] = [];
    const push = (interval: Interval) => {
        heap.push(interval);
        let i = heap.length - 1;
        while (i > 0) {
            const parent = (i - 1) >> 1;
            if (heap[parent].lower <= interval.lower) break;
            heap[i] = heap[parent];
            i = parent;
        }
        heap[i] = interval;
    };
    const pop = () => {
        const first = heap[0],
            last = heap.pop()!;
        if (heap.length) {
            let i = 0;
            while (i * 2 + 1 < heap.length) {
                let child = i * 2 + 1;
                if (child + 1 < heap.length && heap[child + 1].lower < heap[child].lower) child++;
                if (last.lower <= heap[child].lower) break;
                heap[i] = heap[child];
                i = child;
            }
            heap[i] = last;
        }
        return first;
    };
    const interval = (lo: number, hi: number) => {
        for (const angle of [lo, (lo + hi) / 2, hi]) {
            const result = evaluate(angle);
            if (result.distance < best.distance) best = result;
        }
        const lower = Math.max(
            0,
            chordDistance(circle.pointAt(lo), circle.pointAt(hi), other).distance -
                circle.radius * (1 - Math.cos((hi - lo) / 2)),
        );
        if (lower < best.distance) push({ lo, hi, lower });
    };
    const span = Math.sign(circle.lengthAngle) * Math.min(Math.abs(circle.lengthAngle), TAU),
        count = Math.max(1, Math.ceil(Math.abs(span) / (Math.PI / 2)));
    for (let i = 0; i < count; i++) {
        const a = circle.startAngle + (span * i) / count,
            b = circle.startAngle + (span * (i + 1)) / count;
        interval(Math.min(a, b), Math.max(a, b));
    }
    let iterations = 0;
    while (heap.length && best.distance - heap[0].lower > tolerance && iterations++ < maximum) {
        const node = pop(),
            mid = (node.lo + node.hi) / 2;
        interval(node.lo, mid);
        interval(mid, node.hi);
    }
    const errorBound = heap.length ? Math.max(0, best.distance - heap[0].lower) : 0;
    if (errorBound > tolerance)
        throw new RangeError(
            `Arc distance did not converge; remaining distance bound ${errorBound}`,
        );
    return { ...best, errorBound, iterations };
}

function support(shape: Geometry, direction: Vec3): Vec3 {
    const object = shape as any;
    if (shape.kind === 'Disk') {
        const radial = direction
            .clone()
            .sub(object.normal.clone().multiplyScalar(direction.dot(object.normal)));
        return object.center.clone().add(radial.normalize().multiplyScalar(object.radius));
    }
    if (shape.kind === 'Box') {
        if (object.isEmpty()) throw new RangeError('Cannot query an empty box');
        return new Vec3(
            ...((['x', 'y', 'z'] as const).map((axis) =>
                direction[axis] >= 0 ? object.max[axis] : object.min[axis],
            ) as [number, number, number]),
        );
    }
    if (shape.kind === 'Triangle' || shape.kind === 'Rectangle') {
        const points = Array.from(
            { length: shape.kind === 'Triangle' ? 3 : 4 },
            (_, i) => object[i] as Vec3,
        );
        return points.reduce((a, b) => (a.dot(direction) > b.dot(direction) ? a : b)).clone();
    }
    throw new RangeError(`Unsupported convex support: ${shape.kind}`);
}
interface SupportPoint {
    a: Vec3;
    b: Vec3;
    v: Vec3;
}
function solveLinear(matrix: number[][], rhs: number[]): number[] | undefined {
    const a = matrix.map((row, i) => [...row, rhs[i]]),
        n = rhs.length;
    for (let i = 0; i < n; i++) {
        let pivot = i;
        for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[pivot][i])) pivot = j;
        if (Math.abs(a[pivot][i]) < 1e-25) return undefined;
        [a[i], a[pivot]] = [a[pivot], a[i]];
        const scale = a[i][i];
        for (let k = i; k <= n; k++) a[i][k] /= scale;
        for (let j = 0; j < n; j++)
            if (j !== i) {
                const coefficient = a[j][i];
                for (let k = i; k <= n; k++) a[j][k] -= coefficient * a[i][k];
            }
    }
    return a.map((row) => row[n]);
}
function closestSimplex(points: SupportPoint[]) {
    let best: { points: SupportPoint[]; weights: number[]; v: Vec3 } | undefined;
    for (let mask = 1; mask < 1 << points.length; mask++) {
        const subset = points.filter((_, i) => mask & (1 << i));
        if (subset.length > 4) continue;
        const origin = subset[0].v,
            axes = subset.slice(1).map((p) => p.v.clone().sub(origin)),
            solution = axes.length
                ? solveLinear(
                      axes.map((a) => axes.map((b) => a.dot(b))),
                      axes.map((a) => -a.dot(origin)),
                  )
                : [];
        if (!solution) continue;
        const weights = [1 - solution.reduce((s, x) => s + x, 0), ...solution];
        if (weights.some((w) => w < -1e-10)) continue;
        const positive = weights.map((w) => Math.max(0, w)),
            sum = positive.reduce((s, x) => s + x, 0);
        positive.forEach((w, i) => (positive[i] = w / sum));
        const v = subset.reduce(
            (s, p, i) => s.add(p.v.clone().multiplyScalar(positive[i])),
            new Vec3(),
        );
        if (!best || v.lengthSq() < best.v.lengthSq())
            best = { points: subset, weights: positive, v };
    }
    return best!;
}
/** GJK closest witnesses with a support-plane distance certificate. */
function convexDisk(disk: Disk, other: Geometry, options: CurvedQueryOptions): DistanceResult {
    const tolerance = options.tolerance ?? 1e-8 * Math.max(1, disk.radius),
        max = options.maximumIterations ?? 2048;
    if (!Number.isFinite(tolerance) || tolerance <= 0 || !Number.isSafeInteger(max) || max < 1)
        throw new RangeError('Invalid curved query options');
    const sample = (d: Vec3): SupportPoint => {
        const a = support(disk, d.clone().negate()),
            b = support(other, d);
        return { a, b, v: a.clone().sub(b) };
    };
    let simplex = closestSimplex([sample(new Vec3(1, 0, 0))]);
    for (let iterations = 0; iterations < max; iterations++) {
        const upper = simplex.v.length(),
            p = upper ? sample(simplex.v) : undefined,
            lower = p ? Math.max(0, simplex.v.dot(p.v) / upper) : 0,
            errorBound = upper - lower;
        if (errorBound <= tolerance) {
            const a = new Vec3(),
                b = new Vec3();
            simplex.points.forEach((p, i) => {
                a.add(p.a.clone().multiplyScalar(simplex.weights[i]));
                b.add(p.b.clone().multiplyScalar(simplex.weights[i]));
            });
            return { ...distanceResult(a, b), errorBound, iterations };
        }
        simplex = closestSimplex([
            ...simplex.points.filter((_, i) => simplex.weights[i] > 1e-12),
            p!,
        ]);
    }
    throw new RangeError('Convex disk distance did not converge');
}
export function diskDistance(
    disk: Disk,
    other: Geometry,
    options: CurvedQueryOptions = {},
): DistanceResult {
    const pieces = decomposed(other);
    if (pieces) return bestOf(pieces.map((piece) => diskDistance(disk, piece, options)));
    if (other.kind === 'Point') return disk.distancePoint(other as Vec3);
    if (other.kind === 'Circle')
        return reverseDistance(circleDistance(other as Circle, disk, options));
    if (other.kind === 'Plane') return curvePlane(disk, other as Plane);
    if (other.kind === 'Sphere')
        return roundedDistance(disk.distancePoint((other as any).center), 0, (other as any).radius);
    if (other.kind === 'Capsule')
        return roundedDistance(
            diskDistance(disk, new Segment((other as any).p0, (other as any).p1), options),
            0,
            (other as any).radius,
        );
    if (['Line', 'Ray', 'Segment'].includes(other.kind)) {
        const linear = other as any;
        return reverseDistance(
            linearDisk(
                linear.origin ?? linear.p0,
                other.kind === 'Segment' ? linear.p1.clone().sub(linear.p0) : linear.direction,
                other.kind === 'Line' ? -Infinity : 0,
                other.kind === 'Segment' ? 1 : Infinity,
                disk,
            ),
        );
    }
    return convexDisk(disk, other, options);
}
