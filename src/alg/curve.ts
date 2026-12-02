import type { Vec3 } from '../math/Vec3';
export interface CatmullRomOptions {
    closed?: boolean;
    alpha?: number;
}
export class Curve {
    /** Barry-Goldman interpolation; alpha=0 uniform, .5 centripetal, 1 chordal. */
    static catmullRom(points: readonly Vec3[], t: number, options: CatmullRomOptions = {}): Vec3 {
        const alpha = options.alpha ?? 0.5,
            closed = options.closed ?? false;
        if (!Number.isFinite(t) || !Number.isFinite(alpha) || alpha < 0 || alpha > 1)
            throw new RangeError('Invalid curve parameter');
        if (!points.length) throw new RangeError('A curve needs at least one control point');
        if (points.length === 1) return points[0].clone();
        const count = closed ? points.length : points.length - 1,
            u = (closed ? ((t % 1) + 1) % 1 : Math.max(0, Math.min(1, t))) * count,
            i = Math.min(count - 1, Math.floor(u)),
            f = u - i;
        const at = (index: number): Vec3 =>
            closed
                ? points[((index % points.length) + points.length) % points.length]
                : index < 0
                  ? points[0].clone().multiplyScalar(2).sub(points[1])
                  : index >= points.length
                    ? points.at(-1)!.clone().multiplyScalar(2).sub(points.at(-2)!)
                    : points[index];
        const p = [at(i - 1), at(i), at(i + 1), at(i + 2)],
            knots = [0];
        for (let j = 1; j < 4; j++)
            knots.push(
                knots[j - 1] +
                    (alpha === 0 ? 1 : Math.max(1e-12, p[j].distanceTo(p[j - 1]) ** alpha)),
            );
        const value = knots[1] + f * (knots[2] - knots[1]);
        const mix = (a: Vec3, b: Vec3, lo: number, hi: number) =>
            a.clone().lerp(b, (value - lo) / (hi - lo));
        const a1 = mix(p[0], p[1], knots[0], knots[1]),
            a2 = mix(p[1], p[2], knots[1], knots[2]),
            a3 = mix(p[2], p[3], knots[2], knots[3]);
        return mix(
            mix(a1, a2, knots[0], knots[2]),
            mix(a2, a3, knots[1], knots[3]),
            knots[1],
            knots[2],
        );
    }
    /** @deprecated Historical spelling. */
    static cutmull(points: readonly Vec3[], t: number, options: CatmullRomOptions = {}) {
        return this.catmullRom(points, t, options);
    }
    static sample(points: readonly Vec3[], segments = 32, options: CatmullRomOptions = {}) {
        if (!Number.isSafeInteger(segments) || segments < 1)
            throw new RangeError('Invalid segment count');
        return Array.from({ length: segments + 1 }, (_, i) =>
            this.catmullRom(points, i / segments, options),
        );
    }
}
