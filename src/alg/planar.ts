import { Vec3, v3 } from '../math/Vec3';
import { recognitionPlane } from './common';
import { booleanRings, offsetRings, cleanRing, type Ring } from './polygon-kernel';
/** Local orthonormal projection and quantization; precision is 1/scale. */
function coordinates(rings: Vec3[][], normal?: Vec3, scale = 1e6) {
    if (!(scale > 0) || !Number.isFinite(scale))
        throw new RangeError('Scale must be finite and positive');
    const points = rings.flat(),
        origin = points[0] ?? v3(),
        n =
            normal?.clone().normalize() ??
            (points.length >= 3 ? recognitionPlane(points).normal : Vec3.UnitZ);
    if (!n.lengthSq() || ![n.x, n.y, n.z].every(Number.isFinite))
        throw new RangeError('Normal must be finite and non-zero');
    const u = n
            .clone()
            .cross(Math.abs(n.x) < 0.9 ? Vec3.UnitX : Vec3.UnitY)
            .normalize(),
        v = n.clone().cross(u);
    const paths: Ring[] = rings.map((ring) =>
        ring.map((point) => {
            const offset = point.clone().sub(origin);
            if (Math.abs(offset.dot(n)) > 1e-6) throw new RangeError('Paths must be coplanar');
            const X = Math.round(offset.dot(u) * scale),
                Y = Math.round(offset.dot(v) * scale);
            if (
                !Number.isSafeInteger(X) ||
                !Number.isSafeInteger(Y) ||
                Math.max(Math.abs(X), Math.abs(Y)) > 1e14
            )
                throw new RangeError('Coordinates exceed clipping precision range');
            return { X, Y };
        }),
    );
    const restore = (output: Ring[]) =>
        output.map((ring) =>
            ring.map((p) =>
                origin
                    .clone()
                    .add(u.clone().multiplyScalar(Math.round(p.X) / scale))
                    .add(v.clone().multiplyScalar(Math.round(p.Y) / scale)),
            ),
        );
    return { paths, restore, scale };
}
/** Even-odd Boolean clipping, including self intersections, holes and shared edges.
 * Project-owned TypeScript arrangement, O(E²) edge intersection phase. */
export function clipPolygons(
    subject: Vec3[][],
    clip: Vec3[][],
    operation: 'intersection' | 'union' | 'difference' | 'xor' = 'intersection',
    normal?: Vec3,
    scale = 1e6,
): Vec3[][] {
    if (!['intersection', 'union', 'difference', 'xor'].includes(operation))
        throw new RangeError('Unknown clipping operation');
    if (!subject.length && !clip.length) return [];
    const mapped = coordinates([...subject, ...clip], normal, scale);
    return mapped.restore(
        booleanRings(
            mapped.paths.slice(0, subject.length),
            mapped.paths.slice(subject.length),
            operation,
        ),
    );
}
/** Offset with miter/square/round joins. Round arcs use at most 7.5° steps. */
export function offsetPaths(
    rings: Vec3[][],
    delta: number,
    normal?: Vec3,
    join = 2,
    end = 4,
    miterLimit = 2,
    scale = 1e6,
): Vec3[][] {
    if (
        !Number.isFinite(delta) ||
        !Number.isFinite(miterLimit) ||
        miterLimit < 1 ||
        ![0, 1, 2].includes(join) ||
        !Number.isInteger(end) ||
        end < 0 ||
        end > 6 ||
        Math.abs(delta * scale) > 1e14
    )
        throw new RangeError('Invalid offset, join, end or miter limit');
    if (!rings.length) return [];
    const mapped = coordinates(rings, normal, scale);
    return mapped.restore(offsetRings(mapped.paths, delta * scale, join, end, miterLimit));
}
export function cleanPolygon(points: Vec3[], tolerance = 1e-6, normal?: Vec3): Vec3[] {
    if (tolerance < 0 || !Number.isFinite(tolerance))
        throw new RangeError('Tolerance must be finite and non-negative');
    if (points.length < 3) return points.map((p) => p.clone());
    const mapped = coordinates([points], normal);
    return mapped.restore([cleanRing(mapped.paths[0], tolerance * mapped.scale)])[0];
}
export function simplifyPolygon(points: Vec3[], normal?: Vec3): Vec3[][] {
    if (points.length < 3) return [];
    return clipPolygons([points], [], 'union', normal);
}
