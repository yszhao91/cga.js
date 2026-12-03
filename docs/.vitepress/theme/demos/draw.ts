import * as cga from '../../../../src/index';
import { colors, type V, type Drawing } from './model';
export const xyz = (point: any): V =>
    Array.isArray(point)
        ? [Number(point[0]), Number(point[1]), Number(point[2] ?? 0)]
        : [Number(point.x), Number(point.y), Number(point.z ?? 0)];
export const cloud = (
    points: readonly any[],
    color = colors.a,
    label = 'Input point',
): Drawing => ({
    kind: 'points',
    points: points.map(xyz),
    color,
    label,
    size: 7,
});
export const path = (
    points: readonly any[],
    color = colors.result,
    closed = false,
    label = 'Result',
): Drawing => ({ kind: 'line', points: points.map(xyz), color, closed, label });
export const mesh = (
    geometry: any,
    color = colors.result,
    label = 'Result mesh',
    opacity = 0.7,
): Drawing => ({
    kind: 'mesh',
    points: Array.from(
        { length: geometry.position.length / 3 },
        (_, i) =>
            [
                geometry.position[i * 3],
                geometry.position[i * 3 + 1],
                geometry.position[i * 3 + 2],
            ] as V,
    ),
    indices: geometry.index ? Array.from(geometry.index) : undefined,
    color,
    label,
    opacity,
});
export function faceMesh(
    vertices: readonly any[],
    faces: readonly (readonly number[])[],
    color = colors.result,
    label = 'Result',
): Drawing {
    const indices: number[] = [];
    for (const face of faces)
        for (let j = 1; j + 1 < face.length; j++) indices.push(face[0], face[j], face[j + 1]);
    return { kind: 'mesh', points: vertices.map(xyz), indices, color, label, opacity: 0.6 };
}
export function ring(points: readonly any[], color = colors.result, label = 'Contour'): Drawing[] {
    return [path(points, color, true, label), cloud(points, color, 'Vertices')];
}
export function shapeDrawing(shape: any, color = colors.a, label = 'Geometry'): Drawing[] {
    const { v3 } = cga;
    const kind = shape.kind;
    if (kind === 'Point') return [cloud([shape], color, label)];
    if (['Line', 'Ray', 'Segment', 'Capsule'].includes(kind)) {
        const origin = shape.origin ?? shape.p0,
            direction = shape.direction;
        const points =
            kind === 'Line'
                ? [
                      origin.clone().add(direction.clone().multiplyScalar(-6)),
                      origin.clone().add(direction.clone().multiplyScalar(6)),
                  ]
                : kind === 'Ray'
                  ? [origin, origin.clone().add(direction.clone().multiplyScalar(6))]
                  : [shape.p0, shape.p1];
        const result: Drawing[] = [
            path(points, color, false, label),
            cloud([origin], color, 'Start'),
        ];
        if (kind === 'Ray')
            result.push({ kind: 'arrow', points: [xyz(origin), xyz(points[1])], color, label });
        if (kind === 'Capsule') {
            const axis = shape.p1.clone().sub(shape.p0).normalize(),
                u = axis
                    .clone()
                    .cross(Math.abs(axis.y) < 0.9 ? v3(0, 1, 0) : v3(1, 0, 0))
                    .normalize(),
                v = axis.clone().cross(u),
                vertices: V[] = [],
                faces: number[][] = [];
            for (let j = 0; j <= 17; j++) {
                const t =
                        j <= 8
                            ? -Math.PI / 2 + ((j / 8) * Math.PI) / 2
                            : (((j - 9) / 8) * Math.PI) / 2,
                    center = j <= 8 ? shape.p0 : shape.p1;
                for (let i = 0; i < 24; i++) {
                    const angle = (i / 24) * Math.PI * 2,
                        p = center
                            .clone()
                            .add(axis.clone().multiplyScalar(Math.sin(t) * shape.radius))
                            .add(
                                u
                                    .clone()
                                    .multiplyScalar(Math.cos(t) * Math.cos(angle) * shape.radius),
                            )
                            .add(
                                v
                                    .clone()
                                    .multiplyScalar(Math.cos(t) * Math.sin(angle) * shape.radius),
                            );
                    vertices.push(xyz(p));
                    if (j && i < 24) {
                        const a = (j - 1) * 24 + i,
                            b = (j - 1) * 24 + ((i + 1) % 24),
                            c = j * 24 + ((i + 1) % 24),
                            d = j * 24 + i;
                        faces.push([a, b, c, d]);
                    }
                }
            }
            result.push(faceMesh(vertices, faces, color, label));
        }
        return result;
    }
    if (kind === 'Sphere')
        return [
            {
                kind: 'sphere',
                center: xyz(shape.center),
                radius: shape.radius,
                color,
                label,
                opacity: 0.38,
            },
        ];
    if (kind === 'Circle' || kind === 'Disk') {
        const circle =
                kind === 'Circle'
                    ? shape
                    : new cga.Circle(shape.center, shape.radius, 0, Math.PI * 2, shape.normal),
            points = Array.from({ length: 97 }, (_, i) =>
                circle.pointAt(
                    circle.startAngle +
                        (Math.sign(circle.lengthAngle) *
                            Math.min(Math.abs(circle.lengthAngle), Math.PI * 2) *
                            i) /
                            96,
                ),
            );
        if (kind === 'Circle')
            return [
                path(points, color, false, label),
                cloud([points[0], points.at(-1)], color, 'Arc endpoints'),
            ];
        return [
            faceMesh(
                [shape.center, ...points],
                Array.from({ length: 96 }, (_, i) => [0, i + 1, i + 2]),
                color,
                label,
            ),
            path(points, color, false, label),
        ];
    }
    if (kind === 'Plane') {
        const center = shape.origin,
            u = shape.normal
                .clone()
                .normalize()
                .cross(Math.abs(shape.normal.x) < 0.9 ? v3(1, 0, 0) : v3(0, 1, 0))
                .normalize()
                .multiplyScalar(4),
            v = shape.normal.clone().normalize().cross(u).normalize().multiplyScalar(4),
            points = [
                center.clone().sub(u).sub(v),
                center.clone().add(u).sub(v),
                center.clone().add(u).add(v),
                center.clone().sub(u).add(v),
            ];
        return [
            faceMesh(points, [[0, 1, 2, 3]], color, label),
            {
                kind: 'arrow',
                points: [xyz(center), xyz(center.clone().add(shape.normal.clone().normalize()))],
                color,
                label: 'Normal',
            },
        ];
    }
    if (kind === 'Box') {
        const points = Array.from({ length: 8 }, (_, i) =>
            v3(
                i & 1 ? shape.max.x : shape.min.x,
                i & 2 ? shape.max.y : shape.min.y,
                i & 4 ? shape.max.z : shape.min.z,
            ),
        );
        return [
            faceMesh(
                points,
                [
                    [0, 2, 3, 1],
                    [4, 5, 7, 6],
                    [0, 1, 5, 4],
                    [2, 6, 7, 3],
                    [0, 4, 6, 2],
                    [1, 3, 7, 5],
                ],
                color,
                label,
            ),
        ];
    }
    const points = (shape.array ?? shape.toArray?.() ?? []) as any[];
    if (kind === 'Polyline')
        return [path(points, color, false, label), cloud(points, color, 'Node')];
    if (kind === 'Shape')
        return [
            mesh(shape.toGeometry(), color, label),
            ...ring(points, color, label),
            ...shape.holes.flatMap((hole: any[]) => ring(hole, color, 'Hole')),
        ];
    if (kind === 'Polygon') {
        const indices = cga.triangulation(points);
        return [
            faceMesh(
                points,
                Array.from({ length: indices.length / 3 }, (_, i) =>
                    indices.slice(i * 3, i * 3 + 3),
                ),
                color,
                label,
            ),
            ...ring(points, color, label),
        ];
    }
    if (kind === 'Triangle' || kind === 'Rectangle')
        return [
            faceMesh(
                Array.from(shape),
                kind === 'Triangle' ? [[0, 1, 2]] : [[0, 1, 2, 3]],
                color,
                label,
            ),
            path(Array.from(shape), color, true, label),
        ];
    return [];
}
export function witnesses(result: any): Drawing[] {
    return result?.closests
        ? [
              path(result.closests, colors.result, false, 'Nearest distance'),
              { ...cloud(result.closests, colors.result, 'Closest point'), size: 4 },
          ]
        : [];
}
export function solidDrawing(solid: any, color = colors.result): Drawing[] {
    const polygons = solid.toPolygons(),
        vertices: any[] = [],
        faces: number[][] = [];
    for (const face of polygons) {
        const start = vertices.length;
        vertices.push(...face.vertices);
        faces.push(face.vertices.map((_: any, i: number) => start + i));
    }
    return [faceMesh(vertices, faces, color, 'CSG result')];
}
