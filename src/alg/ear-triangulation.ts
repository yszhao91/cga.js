/** Project-owned ear clipping with visible bridges for holes.
 * Indices reference the original concatenated rings. Accepts simple, disjoint
 * rings; normalize self intersections before calling triangulation. */
import { inside, signedArea, type XY, type Ring } from './polygon-kernel';
interface Vertex extends XY {
    index: number;
}
const orient = (a: XY, b: XY, c: XY) => (b.X - a.X) * (c.Y - a.Y) - (b.Y - a.Y) * (c.X - a.X);
const same = (a: XY, b: XY) => a.X === b.X && a.Y === b.Y;
function between(a: XY, b: XY, p: XY, epsilon: number) {
    return (
        Math.abs(orient(a, b, p)) <= epsilon &&
        p.X >= Math.min(a.X, b.X) &&
        p.X <= Math.max(a.X, b.X) &&
        p.Y >= Math.min(a.Y, b.Y) &&
        p.Y <= Math.max(a.Y, b.Y)
    );
}
function crosses(a: XY, b: XY, c: XY, d: XY, epsilon: number) {
    if (same(a, c) || same(a, d) || same(b, c) || same(b, d)) return false;
    const ac = orient(a, b, c),
        ad = orient(a, b, d),
        ca = orient(c, d, a),
        cb = orient(c, d, b);
    return (
        (((ac > epsilon && ad < -epsilon) || (ac < -epsilon && ad > epsilon)) &&
            ((ca > epsilon && cb < -epsilon) || (ca < -epsilon && cb > epsilon))) ||
        between(a, b, c, epsilon) ||
        between(a, b, d, epsilon) ||
        between(c, d, a, epsilon) ||
        between(c, d, b, epsilon)
    );
}
export function triangulateRings(input: readonly Ring[]): number[] {
    let index = 0;
    const rings: Vertex[][] = input.map((ring) => {
        const values = ring.map((p) => ({ ...p, index: index++ }));
        return values.filter((p, i) => !same(p, values[(i + values.length - 1) % values.length]));
    });
    if (!rings.length || rings[0].length < 3) return [];
    let extent = 0;
    for (const ring of rings)
        for (const p of ring) {
            if (!Number.isFinite(p.X) || !Number.isFinite(p.Y))
                throw new RangeError('Triangulation coordinates must be finite');
            extent = Math.max(extent, Math.abs(p.X), Math.abs(p.Y));
        }
    if (!extent) return [];
    // Normalize a local projection so small model units do not collapse under an
    // absolute orientation threshold. Vertex indices still refer to the originals.
    for (const ring of rings)
        for (const p of ring) {
            p.X /= extent;
            p.Y /= extent;
        }
    const epsilon = Number.EPSILON * 16;
    const boundaries = rings.filter((r) => r.length >= 3);
    if (!boundaries.length) return [];
    for (const ring of boundaries)
        if (new Set(ring.map((p) => `${p.X},${p.Y}`)).size !== ring.length)
            throw new RangeError('Triangulation requires simple rings without repeated vertices');
    for (const ring of boundaries)
        if (ring.some((p) => !Number.isFinite(p.X) || !Number.isFinite(p.Y)))
            throw new RangeError('Triangulation coordinates must be finite');
    for (let r = 0; r < boundaries.length; r++)
        for (let s = r + 1; s < boundaries.length; s++) {
            const a = boundaries[r],
                b = boundaries[s];
            if (
                a.some((p, i) =>
                    b.some(
                        (q, j) =>
                            same(p, q) ||
                            crosses(p, a[(i + 1) % a.length], q, b[(j + 1) % b.length], epsilon),
                    ),
                )
            )
                throw new RangeError('Triangulation rings must not touch or intersect');
            if (r > 0 && (inside(a[0], [b]) || inside(b[0], [a])))
                throw new RangeError('Triangulation holes must not overlap or nest');
        }
    for (const ring of boundaries)
        for (let i = 0; i < ring.length; i++)
            for (let j = i + 1; j < ring.length; j++)
                if (
                    j !== i + 1 &&
                    !(i === 0 && j === ring.length - 1) &&
                    crosses(
                        ring[i],
                        ring[(i + 1) % ring.length],
                        ring[j],
                        ring[(j + 1) % ring.length],
                        epsilon,
                    )
                )
                    throw new RangeError('Triangulation requires simple rings');
    let polygon = signedArea(boundaries[0]) > 0 ? [...boundaries[0]] : [...boundaries[0]].reverse();
    const holes = boundaries
        .slice(1)
        .map((r) => (signedArea(r) < 0 ? [...r] : [...r].reverse()))
        .sort((a, b) => Math.max(...b.map((p) => p.X)) - Math.max(...a.map((p) => p.X)));
    for (const hole of holes) {
        if (!hole.every((p) => inside(p, [boundaries[0]])))
            throw new RangeError('Hole must be strictly inside the boundary');
        let hi = 0;
        hole.forEach((p, i) => {
            if (p.X > hole[hi].X || (p.X === hole[hi].X && p.Y < hole[hi].Y)) hi = i;
        });
        const h = hole[hi];
        let best = -1,
            length = Infinity;
        for (let i = 0; i < polygon.length; i++) {
            const candidate = polygon[i],
                d = (candidate.X - h.X) ** 2 + (candidate.Y - h.Y) ** 2;
            if (d >= length) continue;
            const midpoint = { X: (h.X + candidate.X) / 2, Y: (h.Y + candidate.Y) / 2 };
            if (!inside(midpoint, boundaries)) continue;
            if (
                [...boundaries, polygon].some((r) =>
                    r.some((a, j) => crosses(h, candidate, a, r[(j + 1) % r.length], epsilon)),
                )
            )
                continue;
            best = i;
            length = d;
        }
        if (best < 0) throw new RangeError('Holes must be disjoint and admit a visible bridge');
        const walk = [...hole.slice(hi), ...hole.slice(0, hi), h];
        polygon = [
            ...polygon.slice(0, best + 1),
            ...walk,
            polygon[best],
            ...polygon.slice(best + 1),
        ];
    }
    const triangles: number[] = [];
    while (polygon.length > 3) {
        let found = false;
        for (let i = 0; i < polygon.length; i++) {
            const previous = (i + polygon.length - 1) % polygon.length,
                next = (i + 1) % polygon.length,
                a = polygon[previous],
                b = polygon[i],
                c = polygon[next];
            if (orient(a, b, c) <= epsilon) continue;
            const blocked = polygon.some(
                (p, j) =>
                    j !== previous &&
                    j !== i &&
                    j !== next &&
                    !same(p, a) &&
                    !same(p, b) &&
                    !same(p, c) &&
                    orient(a, b, p) >= -epsilon &&
                    orient(b, c, p) >= -epsilon &&
                    orient(c, a, p) >= -epsilon,
            );
            if (blocked) continue;
            triangles.push(a.index, b.index, c.index);
            polygon.splice(i, 1);
            found = true;
            break;
        }
        if (!found) {
            const collinear = polygon.findIndex((b, i) => {
                const a = polygon[(i + polygon.length - 1) % polygon.length],
                    c = polygon[(i + 1) % polygon.length];
                return (
                    same(a, b) ||
                    same(b, c) ||
                    (Math.abs(orient(a, b, c)) <= epsilon && between(a, c, b, epsilon))
                );
            });
            if (collinear < 0)
                throw new RangeError('Polygon is degenerate or contains intersecting holes');
            polygon.splice(collinear, 1);
        }
    }
    if (polygon.length === 3 && orient(polygon[0], polygon[1], polygon[2]) > epsilon)
        triangles.push(...polygon.map((p) => p.index));
    return triangles;
}
