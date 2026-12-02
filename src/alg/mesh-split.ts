import { Vec3 } from '../math/Vec3';
import type { Plane } from '../struct/3d/Plane';
import type { IGeometry } from '../render/geometry';
import { PolyTree, type PolyNode } from '../struct/polyTree';
import { triangulation } from './trianglution';
export interface MeshSplitOptions {
    cap?: boolean;
    tolerance?: number;
}

/** Cap closed manifold cuts, including disjoint contours and nested holes. */
export function capGeometrySplit(
    plane: Plane,
    positive: IGeometry,
    negative: IGeometry,
    tolerance = 1e-8,
) {
    if (!Number.isFinite(tolerance) || tolerance <= 0)
        throw new RangeError('Cut tolerance must be positive and finite');
    if (!positive.position.length || !negative.position.length) return;
    const vertices: Vec3[] = [],
        edges = new Map<string, { a: number; b: number; count: number }>();
    const vertex = (p: Vec3) => {
        const found = vertices.findIndex((v) => v.distanceTo(p) <= tolerance);
        if (found >= 0) return found;
        vertices.push(p);
        return vertices.length - 1;
    };
    const indices =
        positive.index ?? Array.from({ length: positive.position.length / 3 }, (_, i) => i);
    for (let i = 0; i < indices.length; i += 3)
        for (let j = 0; j < 3; j++) {
            const p = new Vec3().fromArray(positive.position, indices[i + j] * 3),
                q = new Vec3().fromArray(positive.position, indices[i + ((j + 1) % 3)] * 3);
            if (
                Math.abs(plane.signedDistanceToPoint(p)) > tolerance ||
                Math.abs(plane.signedDistanceToPoint(q)) > tolerance ||
                p.distanceTo(q) <= tolerance
            )
                continue;
            const a = vertex(p),
                b = vertex(q),
                key = a < b ? `${a},${b}` : `${b},${a}`,
                entry = edges.get(key);
            if (entry) entry.count++;
            else edges.set(key, { a, b, count: 1 });
        }
    const adjacency = new Map<number, number[]>();
    for (const { a, b, count } of edges.values())
        if (count % 2 === 1) {
            adjacency.set(a, [...(adjacency.get(a) ?? []), b]);
            adjacency.set(b, [...(adjacency.get(b) ?? []), a]);
        }
    if ([...adjacency.values()].some((neighbors) => neighbors.length !== 2))
        throw new RangeError('Capping requires a closed manifold cut');
    const used = new Set<number>(),
        rings: Vec3[][] = [];
    for (const start of adjacency.keys()) {
        if (used.has(start)) continue;
        const ring: Vec3[] = [];
        let current = start,
            previous = -1;
        do {
            if (used.has(current)) throw new RangeError('Cut contour is not simple');
            used.add(current);
            ring.push(vertices[current]);
            const next = adjacency.get(current)!.find((value) => value !== previous)!;
            previous = current;
            current = next;
        } while (current !== start);
        if (ring.length >= 3) rings.push(ring);
    }
    const tree = new PolyTree().buildContours(rings, tolerance / 4),
        normal = plane.normal.clone().normalize(),
        u = normal
            .clone()
            .cross(Math.abs(normal.x) < 0.9 ? Vec3.UnitX : Vec3.UnitY)
            .normalize(),
        v = normal.clone().cross(u);
    const append = (target: IGeometry, points: Vec3[], ids: number[], sign: number) => {
        for (let i = 0; i < ids.length; i += 3) {
            const face = ids.slice(i, i + 3),
                [a, b, c] = face.map((index) => points[index]);
            if (b.clone().sub(a).cross(c.clone().sub(a)).dot(normal) * sign < 0)
                [face[1], face[2]] = [face[2], face[1]];
            for (const index of face) {
                const p = points[index];
                target.index!.push(target.position.length / 3);
                target.position.push(p.x, p.y, p.z);
                target.normal?.push(normal.x * sign, normal.y * sign, normal.z * sign);
                target.uv?.push(p.dot(u), p.dot(v));
                target.uv2?.push(p.dot(u), p.dot(v));
                target.tangent?.push(u.x, u.y, u.z, sign);
            }
        }
    };
    const visit = (node: PolyNode) => {
        if (!node.isHole) {
            const holes = node.children
                    .filter((child) => child.isHole)
                    .map((child) => child.contour),
                points = [node.contour, ...holes].flat(),
                ids = triangulation(node.contour, holes, { normal });
            append(positive, points, ids, -1);
            append(negative, points, ids, 1);
        }
        node.children.forEach(visit);
    };
    tree.contours.forEach(visit);
}
