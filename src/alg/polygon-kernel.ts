/** Project-owned planar arrangement kernel. No Clipper or Earcut source is used.
 * Boundary extraction is quadratic in the number of input edges. Coordinates
 * are supplied in a common, local projection by planar.ts. */
export interface XY {
    X: number;
    Y: number;
}
export type Ring = XY[];
const cross = (a: XY, b: XY, c: XY) => (b.X - a.X) * (c.Y - a.Y) - (b.Y - a.Y) * (c.X - a.X);
const distance = (a: XY, b: XY) => Math.hypot(a.X - b.X, a.Y - b.Y);
export const signedArea = (ring: readonly XY[]) =>
    ring.reduce((sum, p, i) => {
        const q = ring[(i + 1) % ring.length];
        return sum + p.X * q.Y - q.X * p.Y;
    }, 0) / 2;
export function inside(point: XY, rings: readonly Ring[]): boolean {
    let result = false;
    for (const ring of rings)
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const a = ring[i],
                b = ring[j];
            if (
                a.Y > point.Y !== b.Y > point.Y &&
                point.X < ((b.X - a.X) * (point.Y - a.Y)) / (b.Y - a.Y) + a.X
            )
                result = !result;
        }
    return result;
}
function winding(point: XY, rings: readonly Ring[]) {
    let value = 0;
    for (const ring of rings)
        for (let i = 0; i < ring.length; i++) {
            const a = ring[i],
                b = ring[(i + 1) % ring.length];
            if (a.Y <= point.Y && b.Y > point.Y && cross(a, b, point) > 0) value++;
            if (a.Y > point.Y && b.Y <= point.Y && cross(a, b, point) < 0) value--;
        }
    return value;
}
export function segmentDistance(p: XY, a: XY, b: XY) {
    const x = b.X - a.X,
        y = b.Y - a.Y,
        d = x * x + y * y,
        t = d ? Math.max(0, Math.min(1, ((p.X - a.X) * x + (p.Y - a.Y) * y) / d)) : 0;
    return Math.hypot(p.X - a.X - t * x, p.Y - a.Y - t * y);
}
export function cleanRing(input: readonly XY[], tolerance = 0): Ring {
    const ring: Ring = [];
    for (const p of input)
        if (!ring.length || distance(p, ring.at(-1)!) > tolerance) ring.push({ ...p });
    if (ring.length > 1 && distance(ring[0], ring.at(-1)!) <= tolerance) ring.pop();
    let changed = true;
    while (changed && ring.length > 2) {
        changed = false;
        for (let i = 0; i < ring.length; i++) {
            if (
                segmentDistance(
                    ring[i],
                    ring[(i + ring.length - 1) % ring.length],
                    ring[(i + 1) % ring.length],
                ) <= tolerance
            ) {
                ring.splice(i, 1);
                changed = true;
                break;
            }
        }
    }
    return ring;
}
interface Edge {
    a: XY;
    b: XY;
    cuts: number[];
}
function split(a: Edge, b: Edge) {
    const rx = a.b.X - a.a.X,
        ry = a.b.Y - a.a.Y,
        sx = b.b.X - b.a.X,
        sy = b.b.Y - b.a.Y,
        qx = b.a.X - a.a.X,
        qy = b.a.Y - a.a.Y;
    const denominator = rx * sy - ry * sx,
        tolerance = Number.EPSILON * 16 * (Math.abs(rx * sy) + Math.abs(ry * sx));
    if (Math.abs(denominator) > tolerance) {
        const t = (qx * sy - qy * sx) / denominator,
            u = (qx * ry - qy * rx) / denominator;
        if (t >= -1e-12 && t <= 1 + 1e-12 && u >= -1e-12 && u <= 1 + 1e-12) {
            a.cuts.push(Math.max(0, Math.min(1, t)));
            b.cuts.push(Math.max(0, Math.min(1, u)));
        }
        return;
    }
    if (
        Math.abs(qx * ry - qy * rx) >
        Number.EPSILON * 32 * (Math.abs(qx * ry) + Math.abs(qy * rx) + 1)
    )
        return;
    const add = (edge: Edge, p: XY) => {
        const dx = edge.b.X - edge.a.X,
            dy = edge.b.Y - edge.a.Y,
            t = Math.abs(dx) > Math.abs(dy) ? (p.X - edge.a.X) / dx : (p.Y - edge.a.Y) / dy;
        if (Number.isFinite(t) && t >= 0 && t <= 1) edge.cuts.push(t);
    };
    add(a, b.a);
    add(a, b.b);
    add(b, a.a);
    add(b, a.b);
}
/** Extract oriented boundaries of a Boolean predicate over a split arrangement. */
export function arrangement(rings: readonly Ring[], filled: (p: XY) => boolean): Ring[] {
    const edges: Edge[] = [];
    let extent = 1;
    for (const ring of rings)
        for (let i = 0; i < ring.length; i++) {
            const a = ring[i],
                b = ring[(i + 1) % ring.length];
            extent = Math.max(extent, Math.abs(a.X), Math.abs(a.Y));
            if (distance(a, b) > 0) edges.push({ a, b, cuts: [0, 1] });
        }
    for (let i = 0; i < edges.length; i++)
        for (let j = i + 1; j < edges.length; j++) split(edges[i], edges[j]);
    const epsilon = Math.max(1e-4, extent * Number.EPSILON * 512),
        snap = Math.max(1e-6, extent * Number.EPSILON * 64);
    const key = (p: XY) => `${Math.round(p.X / snap)},${Math.round(p.Y / snap)}`;
    interface Link {
        a: XY;
        b: XY;
        from: string;
        to: string;
        used: boolean;
    }
    const links: Link[] = [],
        unique = new Set<string>(),
        nodes = new Map<string, XY>();
    const node = (p: XY) => {
        const ix = Math.round(p.X / snap),
            iy = Math.round(p.Y / snap);
        for (let x = ix - 1; x <= ix + 1; x++)
            for (let y = iy - 1; y <= iy + 1; y++) {
                const found = nodes.get(`${x},${y}`);
                if (found && distance(found, p) <= snap) return found;
            }
        nodes.set(key(p), p);
        return p;
    };
    for (const edge of edges) {
        const cuts = [...new Set(edge.cuts)].sort((a, b) => a - b),
            dx = edge.b.X - edge.a.X,
            dy = edge.b.Y - edge.a.Y;
        for (let i = 1; i < cuts.length; i++) {
            if (cuts[i] - cuts[i - 1] < 1e-13) continue;
            let a = node({ X: edge.a.X + dx * cuts[i - 1], Y: edge.a.Y + dy * cuts[i - 1] }),
                b = node({ X: edge.a.X + dx * cuts[i], Y: edge.a.Y + dy * cuts[i] });
            const length = distance(a, b);
            if (length <= epsilon * 0.01) continue;
            const mid = { X: (a.X + b.X) / 2, Y: (a.Y + b.Y) / 2 },
                offset = Math.min(epsilon, length * 1e-4),
                nx = (-(b.Y - a.Y) / length) * offset,
                ny = ((b.X - a.X) / length) * offset;
            const left = filled({ X: mid.X + nx, Y: mid.Y + ny }),
                right = filled({ X: mid.X - nx, Y: mid.Y - ny });
            if (left === right) continue;
            if (!left) [a, b] = [b, a];
            const from = key(a),
                to = key(b),
                id = from + '>' + to;
            if (from === to || unique.has(id)) continue;
            unique.add(id);
            links.push({ a, b, from, to, used: false });
        }
    }
    const outgoing = new Map<string, Link[]>();
    for (const link of links) {
        const bucket = outgoing.get(link.from);
        if (bucket) bucket.push(link);
        else outgoing.set(link.from, [link]);
    }
    const output: Ring[] = [];
    for (const first of links) {
        if (first.used) continue;
        const ring: Ring = [];
        let edge = first;
        for (let count = 0; count <= links.length; count++) {
            edge.used = true;
            ring.push(edge.a);
            if (edge.to === first.from) break;
            const candidates = (outgoing.get(edge.to) ?? []).filter((e) => !e.used);
            if (!candidates.length) throw new Error('Polygon arrangement has an open boundary');
            const reverse = Math.atan2(edge.a.Y - edge.b.Y, edge.a.X - edge.b.X),
                turn = (e: Link) =>
                    (((reverse - Math.atan2(e.b.Y - e.a.Y, e.b.X - e.a.X)) % (Math.PI * 2)) +
                        Math.PI * 2) %
                    (Math.PI * 2);
            candidates.sort((a, b) => turn(a) - turn(b));
            edge = candidates[0];
        }
        const cleaned = cleanRing(ring, epsilon * 0.1);
        if (cleaned.length >= 3 && Math.abs(signedArea(cleaned)) > epsilon * epsilon)
            output.push(cleaned);
    }
    return output;
}
export function booleanRings(
    subject: Ring[],
    clip: Ring[],
    operation: 'intersection' | 'union' | 'difference' | 'xor',
): Ring[] {
    return arrangement([...subject, ...clip], (p) => {
        const a = inside(p, subject),
            b = inside(p, clip);
        switch (operation) {
            case 'intersection':
                return a && b;
            case 'union':
                return a || b;
            case 'difference':
                return a && !b;
            case 'xor':
                return a !== b;
        }
    });
}
function offsetRing(
    points: Ring,
    delta: number,
    join: number,
    miterLimit: number,
    closed: boolean,
): Ring {
    const count = points.length,
        output: Ring = [];
    const direction = (a: XY, b: XY) => {
        const length = distance(a, b);
        return { X: (b.X - a.X) / length, Y: (b.Y - a.Y) / length };
    };
    const corner = (i: number) => {
        const p = points[i],
            previous = direction(points[(i + count - 1) % count], p),
            next = direction(p, points[(i + 1) % count]);
        const a = { X: p.X + previous.Y * delta, Y: p.Y - previous.X * delta },
            b = { X: p.X + next.Y * delta, Y: p.Y - next.X * delta };
        const determinant = previous.X * next.Y - previous.Y * next.X,
            dot = previous.X * next.X + previous.Y * next.Y;
        if (Math.abs(determinant) < 1e-12 && dot > 0) {
            output.push(a);
            return;
        }
        let intersection: XY | undefined;
        if (Math.abs(determinant) > 1e-12) {
            const t = ((b.X - a.X) * next.Y - (b.Y - a.Y) * next.X) / determinant;
            intersection = { X: a.X + previous.X * t, Y: a.Y + previous.Y * t };
        }
        if (determinant * delta < 0 && intersection) {
            output.push(intersection);
            return;
        }
        if (
            join === 2 &&
            intersection &&
            distance(intersection, p) <= Math.abs(delta) * miterLimit
        ) {
            output.push(intersection);
            return;
        }
        const start = Math.atan2(a.Y - p.Y, a.X - p.X);
        let sweep = Math.atan2(b.Y - p.Y, b.X - p.X) - start;
        if (delta > 0) {
            while (sweep < 0) sweep += Math.PI * 2;
        } else {
            while (sweep > 0) sweep -= Math.PI * 2;
        }
        if (join === 1) {
            const steps = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 24)));
            for (let k = 0; k <= steps; k++) {
                const angle = start + (sweep * k) / steps;
                output.push({
                    X: p.X + Math.abs(delta) * Math.cos(angle),
                    Y: p.Y + Math.abs(delta) * Math.sin(angle),
                });
            }
        } else {
            const shift =
                Math.abs(delta) * Math.tan(Math.min(Math.PI - 0.0001, Math.abs(sweep)) / 4);
            output.push(
                { X: a.X + previous.X * shift, Y: a.Y + previous.Y * shift },
                { X: b.X - next.X * shift, Y: b.Y - next.Y * shift },
            );
        }
    };
    if (!closed) {
        const d = direction(points[0], points[1]);
        output.push({ X: points[0].X + d.Y * delta, Y: points[0].Y - d.X * delta });
    }
    for (let i = closed ? 0 : 1; i < (closed ? count : count - 1); i++) corner(i);
    if (!closed) {
        const d = direction(points[count - 2], points[count - 1]);
        output.push({ X: points[count - 1].X + d.Y * delta, Y: points[count - 1].Y - d.X * delta });
    }
    return output;
}
export function offsetRings(
    input: Ring[],
    delta: number,
    join: number,
    end: number,
    miterLimit: number,
): Ring[] {
    const rings = input.map((r) => cleanRing(r, 0)).filter((r) => r.length >= (end === 4 ? 3 : 2));
    if (!rings.length) return [];
    if (delta === 0) return end === 4 ? rings : [];
    if (end === 4) {
        const normalized = rings.map((ring, i) => {
            const depth = rings.filter((r, j) => j !== i && inside(ring[0], [r])).length;
            return signedArea(ring) > 0 === (depth % 2 === 0) ? ring : [...ring].reverse();
        });
        const offsets = normalized.map((r) => offsetRing(r, delta, join, miterLimit, true));
        const result = arrangement(offsets, (p) => winding(p, offsets) > 0);
        if (delta >= 0) return result;
        return result.filter(
            (r) =>
                inside(r[0], rings) &&
                rings.every((original) =>
                    original.every(
                        (a, i) =>
                            segmentDistance(r[0], a, original[(i + 1) % original.length]) >=
                            -delta - 1e-5,
                    ),
                ),
        );
    }
    if (delta < 0) return [];
    const outlines: Ring[] = [];
    for (const ring of rings) {
        if (end === 3) {
            const outer = offsetRing(ring, delta, join, miterLimit, true),
                inner = offsetRing(ring, -delta, join, miterLimit, true);
            outlines.push(outer, inner.reverse());
            continue;
        }
        const points = ring.map((p) => ({ ...p }));
        if (end === 0 || end === 6) {
            const a = points[0],
                b = points[1],
                z = points.at(-1)!,
                y = points.at(-2)!,
                l = distance(a, b),
                k = distance(z, y),
                startDirection = { X: (b.X - a.X) / l, Y: (b.Y - a.Y) / l },
                endDirection = { X: (z.X - y.X) / k, Y: (z.Y - y.Y) / k };
            // Cache both tangents before modifying either endpoint: for a two-point
            // path the opposite tangent refers to the same objects.
            a.X -= startDirection.X * delta;
            a.Y -= startDirection.Y * delta;
            z.X += endDirection.X * delta;
            z.Y += endDirection.Y * delta;
        }
        const right = offsetRing(points, delta, join, miterLimit, false),
            left = offsetRing([...points].reverse(), delta, join, miterLimit, false),
            outline: Ring = [...right];
        const cap = (center: XY, from: XY, to: XY) => {
            const start = Math.atan2(from.Y - center.Y, from.X - center.X);
            for (let i = 1; i < 24; i++) {
                const a = start + (Math.PI * i) / 24;
                outline.push({
                    X: center.X + delta * Math.cos(a),
                    Y: center.Y + delta * Math.sin(a),
                });
            }
            outline.push(to);
        };
        if (end === 1) cap(points.at(-1)!, right.at(-1)!, left[0]);
        outline.push(...left);
        if (end === 1) cap(points[0], left.at(-1)!, right[0]);
        outlines.push(signedArea(outline) > 0 ? outline : outline.reverse());
    }
    return arrangement(outlines, (p) => winding(p, outlines) !== 0);
}
