import Clipper from '../clipper/clipper';
import { Vec3, v3 } from '../math/Vec3';
import { recognitionPlane } from './common';

const library: any = Clipper;

/** Integer clipping with a common orthonormal projection. Precision is 1/scale. */
function coordinates(rings: Vec3[][], normal?: Vec3, scale: number = 1e6) {
    const points = ([] as Vec3[]).concat(...rings);
    if (!(scale > 0) || !Number.isFinite(scale))
        throw new RangeError('Scale must be finite and positive');
    const origin = points[0] || v3();
    const n =
        normal?.clone().normalize() ||
        (points.length >= 3 ? recognitionPlane(points).normal : Vec3.UnitZ);
    if (!n.lengthSq()) throw new RangeError('Normal must be non-zero');
    const u = n
            .clone()
            .cross(Math.abs(n.x) < 0.9 ? Vec3.UnitX : Vec3.UnitY)
            .normalize(),
        v = n.clone().cross(u);
    const paths = rings.map((ring) =>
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
    const restore = (output: Array<Array<{ X: number; Y: number }>>): Vec3[][] =>
        output.map((ring) =>
            ring.map((p) =>
                origin
                    .clone()
                    .add(u.clone().multiplyScalar(p.X / scale))
                    .add(v.clone().multiplyScalar(p.Y / scale)),
            ),
        );
    return { paths, restore, scale };
}

export function clipPolygons(
    subject: Vec3[][],
    clip: Vec3[][],
    operation: 'intersection' | 'union' | 'difference' | 'xor' = 'intersection',
    normal?: Vec3,
    scale: number = 1e6,
): Vec3[][] {
    if (!subject.length && !clip.length) return [];
    const mapped = coordinates([...subject, ...clip], normal, scale),
        engine = new library.Clipper(),
        output: any[] = [];
    engine.AddPaths(mapped.paths.slice(0, subject.length), library.PolyType.ptSubject, true);
    engine.AddPaths(mapped.paths.slice(subject.length), library.PolyType.ptClip, true);
    const types = { intersection: 0, union: 1, difference: 2, xor: 3 };
    if (!(operation in types)) throw new RangeError('Unknown clipping operation');
    engine.Execute(
        types[operation],
        output,
        library.PolyFillType.pftEvenOdd,
        library.PolyFillType.pftEvenOdd,
    );
    return mapped.restore(output);
}

export function offsetPaths(
    rings: Vec3[][],
    delta: number,
    normal?: Vec3,
    join: number = 2,
    end: number = 4,
    miterLimit: number = 2,
    scale: number = 1e6,
): Vec3[][] {
    if (!rings.length) return [];
    if (!Number.isFinite(delta) || !Number.isFinite(miterLimit) || miterLimit < 1)
        throw new RangeError('Invalid offset or miter limit');
    if (
        ![0, 1, 2].includes(join) ||
        !Number.isInteger(end) ||
        end < 0 ||
        end > 6 ||
        Math.abs(delta * scale) > 1e14
    )
        throw new RangeError('Invalid join, end or scaled offset');
    const mapped = coordinates(rings, normal, scale),
        engine = new library.ClipperOffset(miterLimit, 0.25),
        output: any[] = [];
    // Map the public EndType aliases to Clipper's original enumeration.
    const ends = [0, 1, 2, 3, 4, 2, 0];
    engine.AddPaths(mapped.paths, join, ends[end]);
    engine.Execute(output, delta * scale);
    return mapped.restore(output);
}

export function cleanPolygon(points: Vec3[], tolerance: number = 1e-6, normal?: Vec3): Vec3[] {
    if (tolerance < 0 || !Number.isFinite(tolerance))
        throw new RangeError('Tolerance must be finite and non-negative');
    if (points.length < 3) return points.map((p) => p.clone());
    const mapped = coordinates([points], normal);
    return mapped.restore([
        library.Clipper.CleanPolygon(mapped.paths[0], tolerance * mapped.scale),
    ])[0];
}

export function simplifyPolygon(points: Vec3[], normal?: Vec3): Vec3[][] {
    if (points.length < 3) return [];
    const mapped = coordinates([points], normal);
    return mapped.restore(
        library.Clipper.SimplifyPolygon(mapped.paths[0], library.PolyFillType.pftEvenOdd),
    );
}
