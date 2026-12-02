import { Vec3, type IVec2, type IVec3 } from '../math/Vec3';
import type { Vec2 } from '../math/Vec2';
import { Quat } from '../math/Quat';
import type { IGeometry } from '../render/geometry';
import type { ArrayList } from '../struct/data/ArrayList';
import { Path } from '../struct/3d/Path';
import { recognitionPlane } from './common';
import { triangulation, type AxisPlane } from './trianglution';

import { JoinType, EndType } from '../struct/data/extrusion';
export { JoinType, EndType } from '../struct/data/extrusion';
type Position = IVec3 | IVec2;
const point = (p: Position) => {
    const v = new Vec3(p.x, p.y, 'z' in p ? p.z : 0);
    if (![v.x, v.y, v.z].every(Number.isFinite))
        throw new RangeError('Sweep coordinates must be finite');
    return v;
};
const clean = (points: readonly Position[], closed: boolean) => {
    const values = points
        .map(point)
        .filter((p, i, array) => !i || p.distanceToSquared(array[i - 1]) > 1e-24);
    if (closed && values.length > 1 && values[0].distanceToSquared(values.at(-1)!) < 1e-24)
        values.pop();
    return values;
};
const ringNormal = (ring: Vec3[], fallback: Vec3) => {
    const normal = new Vec3();
    for (let i = 0; i < ring.length; i++)
        normal.add(ring[i].clone().cross(ring[(i + 1) % ring.length]));
    return normal.lengthSq() > 1e-24 ? normal.normalize() : fallback.clone().normalize();
};

export interface ILinkSideOption {
    side0: Position[] | number[];
    side1: Position[] | number[];
    holes0?: Vec3[][];
    holes1?: Vec3[][];
    shapeClosed?: boolean;
    autoUV?: boolean;
    uvScalars?: number[];
    segs?: number[];
}
export function linkSide(options: ILinkSideOption): Array<number | Vec3> {
    const { side0: a, side1: b } = options;
    if (a.length !== b.length) throw new RangeError('Profiles must have matching vertex counts');
    const result: Array<number | Vec3> = [],
        count = options.shapeClosed === false ? a.length - 1 : a.length;
    const vertex = (value: Position | number): number | Vec3 =>
        typeof value === 'number'
            ? value
            : typeof (value as any).index === 'number'
              ? (value as any).index
              : point(value);
    for (let i = 0; i < count && a.length > 1; i++) {
        const j = (i + 1) % a.length;
        result.push(...[a[i], a[j], b[j], a[i], b[j], b[i]].map(vertex));
    }
    if ((options.holes0?.length ?? 0) !== (options.holes1?.length ?? 0))
        throw new RangeError('Hole counts must match');
    options.holes0?.forEach((ring, i) =>
        result.push(
            ...linkSide({
                ...options,
                side0: [...ring].reverse(),
                side1: [...options.holes1![i]].reverse(),
                holes0: undefined,
                holes1: undefined,
            }),
        ),
    );
    return result;
}
export interface ILinkSideOptions {
    shapes: Position[][];
    orgShape?: Position[];
    orgHoles?: Position[][];
    sealStart?: boolean;
    sealEnd?: boolean;
    shapeClosed?: boolean;
    pathClosed?: boolean;
    index?: { index: number };
    autoIndex?: boolean;
    generateUV?: boolean;
    axisPlane?: AxisPlane;
    holes?: Position[][][];
    enableSmooth?: boolean;
    smoothAngle?: number;
}
function normals(mesh: IGeometry, smooth: boolean, angle: number) {
    if (!Number.isFinite(angle) || angle < 0 || angle > Math.PI)
        throw new RangeError('Smoothing angle must be in [0, PI]');
    const count = mesh.position.length / 3,
        faceNormals: Vec3[] = [],
        adjacency = new Map<string, number[]>(),
        key = (i: number) => mesh.position.slice(i * 3, i * 3 + 3).join(',');
    for (let i = 0; i < count; i += 3) {
        const [a, b, c] = [i, i + 1, i + 2].map((j) => new Vec3().fromArray(mesh.position, j * 3)),
            n = b.sub(a).cross(c.sub(a));
        faceNormals.push(n);
        for (let j = 0; j < 3; j++) {
            const k = key(i + j),
                bucket = adjacency.get(k);
            if (bucket) bucket.push(i / 3);
            else adjacency.set(k, [i / 3]);
        }
    }
    mesh.normal = [];
    const threshold = Math.cos(angle);
    for (let i = 0; i < count; i++) {
        const face = faceNormals[Math.floor(i / 3)],
            n = face.clone();
        if (smooth) {
            n.set(0, 0, 0);
            for (const j of adjacency.get(key(i))!) {
                const other = faceNormals[j];
                if (face.clone().normalize().dot(other.clone().normalize()) >= threshold - 1e-12)
                    n.add(other);
            }
        }
        n.normalize();
        mesh.normal.push(n.x, n.y, n.z);
    }
}
function indexed(mesh: IGeometry, autoIndex: boolean, index?: { index: number }): IGeometry {
    if (!autoIndex) {
        if (index) index.index += mesh.position.length / 3;
        return mesh;
    }
    const out: IGeometry = { position: [], normal: [], uv: mesh.uv ? [] : undefined, index: [] },
        lookup = new Map<string, number>();
    for (let i = 0; i < mesh.position.length / 3; i++) {
        const p = mesh.position.slice(i * 3, i * 3 + 3),
            n = mesh.normal!.slice(i * 3, i * 3 + 3),
            uv = mesh.uv?.slice(i * 2, i * 2 + 2),
            key = [...p, ...n, ...(uv ?? [])].join(',');
        let id = lookup.get(key);
        if (id === undefined) {
            id = out.position.length / 3;
            lookup.set(key, id);
            out.position.push(...p);
            out.normal!.push(...n);
            out.uv?.push(...uv!);
        }
        out.index!.push(id);
    }
    if (index) index.index += out.position.length / 3;
    return out;
}
/** Stitch profiles and holes, adding oriented caps and complete vertex attributes. */
export function linkSides(options: ILinkSideOptions): IGeometry {
    const closed = options.shapeClosed ?? true,
        pathClosed = options.pathClosed ?? false,
        shapes = options.shapes.map((ring, i) => {
            const points = ring.map(point),
                collapsed =
                    points.length > 0 && points.every((p) => p.distanceTo(points[0]) < 1e-12);
            return collapsed && !pathClosed && (i === 0 || i === options.shapes.length - 1)
                ? points
                : clean(ring, closed);
        });
    if (
        shapes.length < 2 ||
        shapes.some((r) => r.length < (closed ? 3 : 2) || r.length !== shapes[0].length)
    )
        throw new RangeError('At least two matching profiles are required');
    const holes = (options.holes ?? shapes.map(() => [])).map((rings) =>
        rings.map((r) => clean(r, true)),
    );
    if (
        holes.length !== shapes.length ||
        holes.some(
            (rings) =>
                rings.length !== holes[0].length ||
                rings.some((r, j) => r.length < 3 || r.length !== holes[0][j].length),
        )
    )
        throw new RangeError('Hole profiles must match at every station');
    const forward = shapes[1][0].clone().sub(shapes[0][0]),
        n = ringNormal(shapes[0], forward);
    if (n.dot(forward) < 0) {
        shapes.forEach((r) => r.reverse());
        n.negate();
    }
    for (let j = 0; j < holes[0].length; j++) {
        let area = 0;
        const ring = holes[0][j];
        for (let i = 0; i < ring.length; i++)
            area += ring[i]
                .clone()
                .cross(ring[(i + 1) % ring.length])
                .dot(n);
        if (area > 0) holes.forEach((rings) => rings[j].reverse());
    }
    const mesh: IGeometry = { position: [], uv: options.generateUV === false ? undefined : [] };
    const emit = (a: Vec3, b: Vec3, c: Vec3, uv: number[][]) => {
        if (b.clone().sub(a).cross(c.clone().sub(a)).lengthSq() < 1e-30) return;
        for (const [i, p] of [a, b, c].entries()) {
            mesh.position.push(p.x, p.y, p.z);
            mesh.uv?.push(...uv[i]);
        }
    };
    const rings = shapes.map((ring, i) => [ring, ...holes[i]]),
        stations = pathClosed ? shapes.length : shapes.length - 1;
    for (let ring = 0; ring < rings[0].length; ring++) {
        let mileage = 0;
        const profile = rings[0][ring],
            perimeter = Path.getPerMileages([...profile, profile[0]]),
            edges = ring > 0 || closed ? profile.length : profile.length - 1;
        for (let i = 0; i < stations; i++) {
            const next = (i + 1) % rings.length,
                a = rings[i][ring],
                b = rings[next][ring],
                length = a[0].distanceTo(b[0]);
            for (let j = 0; j < edges; j++) {
                const k = (j + 1) % a.length,
                    u0 = perimeter[j],
                    u1 = perimeter[j + 1];
                emit(a[j], a[k], b[k], [
                    [u0, mileage],
                    [u1, mileage],
                    [u1, mileage + length],
                ]);
                emit(a[j], b[k], b[j], [
                    [u0, mileage],
                    [u1, mileage + length],
                    [u0, mileage + length],
                ]);
            }
            mileage += length;
        }
    }
    const cap = (station: number, sign: number) => {
        const ring = rings[station],
            vertices = ring.flat(),
            normal = ringNormal(ring[0], n),
            ids = triangulation(ring[0], ring.slice(1), { normal }),
            u = ring[0][1].clone().sub(ring[0][0]).normalize(),
            v = normal.clone().cross(u);
        for (let i = 0; i < ids.length; i += 3) {
            const face = ids.slice(i, i + 3),
                [a, b, c] = face.map((j) => vertices[j]);
            if (b.clone().sub(a).cross(c.clone().sub(a)).dot(normal) * sign < 0)
                [face[1], face[2]] = [face[2], face[1]];
            const points = face.map((j) => vertices[j]);
            emit(
                points[0],
                points[1],
                points[2],
                points.map((p) => [p.dot(u), p.dot(v)]),
            );
        }
    };
    if (closed && !pathClosed) {
        if (options.sealStart) cap(0, -1);
        if (options.sealEnd) cap(rings.length - 1, 1);
    }
    normals(mesh, options.enableSmooth ?? false, options.smoothAngle ?? Math.PI / 6);
    return indexed(mesh, options.autoIndex ?? true, options.index);
}
export interface IExtrudeOptions {
    fixedY?: boolean;
    shapeClosed?: boolean;
    isClosed2?: boolean;
    textureEnable?: boolean;
    textureScale?: Vec2;
    smoothAngle?: number;
    sealStart?: boolean;
    sealEnd?: boolean;
    normal?: Vec3;
}
export interface IExtrudeOptionsEx {
    shape: Array<Vec3 | IVec3 | Vec2 | IVec2>;
    path: Array<Vec3 | IVec3>;
    holes?: Array<Vec3 | IVec3 | Vec2 | IVec2>[];
    ups?: Array<Vec3 | IVec3>;
    up?: Vec3 | IVec3;
    right?: Vec3;
    shapeClosed?: boolean;
    pathClosed?: boolean;
    textureEnable?: boolean;
    smoothAngle?: number;
    enableSmooth?: boolean;
    sealStart?: boolean;
    sealEnd?: boolean;
    normal?: Vec3;
    autoIndex?: boolean;
    axisPlane?: AxisPlane;
    generateUV?: boolean;
    index?: { index: number };
}
export interface IExtrudeOptionsNext extends Omit<IExtrudeOptionsEx, 'up' | 'right'> {
    up?: Array<Vec3 | IVec3> | Vec3 | IVec3;
    right?: Vec3[] | Vec3;
    shapeCenter?: Vec3;
    jtType?: JoinType;
    etType?: EndType;
    bevelSize?: number;
    roundSegments?: number;
    miterLimit?: number;
}
function sweep(options: IExtrudeOptionsNext): IGeometry {
    const closed = options.pathClosed ?? options.etType === EndType.etClosedLine,
        shapeClosed = options.shapeClosed ?? true;
    let path = clean(options.path, closed),
        profile = clean(options.shape, shapeClosed),
        holes = (options.holes ?? []).map((r) => clean(r, true));
    if (path.length < (closed ? 3 : 2) || profile.length < (shapeClosed ? 3 : 2))
        throw new RangeError('Sweep needs a valid path and profile');
    if (options.shapeCenter) path = path.map((p) => p.add(options.shapeCenter!));
    const feature = options.axisPlane ?? 'xy',
        normal =
            options.normal?.clone().normalize() ??
            (feature === 'xyz'
                ? recognitionPlane(profile).normal
                : feature === 'xz'
                  ? new Vec3(0, -1, 0)
                  : feature === 'yz'
                    ? Vec3.UnitX
                    : Vec3.UnitZ),
        localU = feature === 'yz' ? Vec3.UnitY : Vec3.UnitX;
    if (!normal.lengthSq()) throw new RangeError('Profile normal must be nonzero');
    localU.projectOnPlaneNormal(normal);
    if (!localU.lengthSq()) localU.copy(Vec3.UnitY).projectOnPlaneNormal(normal);
    localU.normalize();
    const localV = normal.clone().cross(localU);
    profile = profile.map((p) => new Vec3(p.dot(localU), p.dot(localV), p.dot(normal)));
    holes = holes.map((r) => r.map((p) => new Vec3(p.dot(localU), p.dot(localV), p.dot(normal))));
    const join = options.jtType ?? JoinType.Miter,
        segments = options.roundSegments ?? 8,
        miterLimit = options.miterLimit ?? 10,
        radius = options.bevelSize ?? Math.max(...profile.map((p) => Math.hypot(p.x, p.y)));
    if (
        ![JoinType.Square, JoinType.Round, JoinType.Miter].includes(join) ||
        !Number.isSafeInteger(segments) ||
        segments < 1 ||
        !Number.isFinite(miterLimit) ||
        miterLimit < 1 ||
        !Number.isFinite(radius) ||
        radius < 0
    )
        throw new RangeError('Invalid sweep join options');
    if (join === JoinType.Round) {
        const rounded: Vec3[] = [];
        for (let i = 0; i < path.length; i++) {
            if (!closed && (i === 0 || i === path.length - 1)) {
                rounded.push(path[i]);
                continue;
            }
            const p = path[i],
                previous = path[(i - 1 + path.length) % path.length],
                next = path[(i + 1) % path.length],
                amount = Math.min(radius, p.distanceTo(previous) * 0.49, p.distanceTo(next) * 0.49),
                a = p.clone().lerp(previous, amount / p.distanceTo(previous)),
                b = p.clone().lerp(next, amount / p.distanceTo(next));
            for (let j = 0; j <= segments; j++) {
                const t = j / segments;
                rounded.push(
                    a
                        .clone()
                        .multiplyScalar((1 - t) ** 2)
                        .add(p.clone().multiplyScalar(2 * t * (1 - t)))
                        .add(b.clone().multiplyScalar(t * t)),
                );
            }
        }
        path = rounded;
    }
    const end = options.etType ?? EndType.Butt;
    if (!closed && [EndType.Square, EndType.etOpenSquare].includes(end)) {
        path[0].add(path[0].clone().sub(path[1]).normalize().multiplyScalar(radius));
        path.at(-1)!.add(path.at(-1)!.clone().sub(path.at(-2)!).normalize().multiplyScalar(radius));
    }
    const stations: Array<{ p: Vec3; t: Vec3; stretch?: Vec3; factor: number; source: number }> =
        [];
    for (let i = 0; i < path.length; i++) {
        const incoming = i
                ? path[i]
                      .clone()
                      .sub(path[i - 1])
                      .normalize()
                : closed
                  ? path[0].clone().sub(path.at(-1)!).normalize()
                  : path[1].clone().sub(path[0]).normalize(),
            outgoing =
                i + 1 < path.length
                    ? path[i + 1].clone().sub(path[i]).normalize()
                    : closed
                      ? path[0].clone().sub(path[i]).normalize()
                      : incoming.clone(),
            t = incoming.clone().add(outgoing).normalize(),
            cos = t.dot(outgoing),
            corner = closed || (i > 0 && i < path.length - 1);
        if (corner && (join === JoinType.Square || cos <= 1 / miterLimit)) {
            stations.push(
                { p: path[i], t: incoming, factor: 1, source: i },
                { p: path[i], t: outgoing, factor: 1, source: i },
            );
        } else {
            const bend = incoming.clone().cross(outgoing).normalize().cross(t).normalize();
            stations.push({
                p: path[i],
                t: corner ? t : outgoing,
                stretch: join === JoinType.Miter && corner ? bend : undefined,
                factor: cos > 0 ? 1 / cos : 1,
                source: i,
            });
        }
    }
    const frames: Array<{ u: Vec3; v: Vec3 }> = [];
    for (let i = 0; i < stations.length; i++) {
        const station = stations[i],
            right = Array.isArray(options.right)
                ? options.right[Math.min(station.source, options.right.length - 1)]
                : options.right,
            up =
                options.ups?.[Math.min(station.source, options.ups.length - 1)] ??
                (Array.isArray(options.up)
                    ? options.up[Math.min(station.source, options.up.length - 1)]
                    : options.up);
        let u: Vec3;
        if (right) u = point(right).projectOnPlaneNormal(station.t);
        else if (up) u = point(up).cross(station.t);
        else if (i)
            u = frames[i - 1].u
                .clone()
                .applyQuat(new Quat().setFromUnitVecs(stations[i - 1].t, station.t));
        else u = (Math.abs(station.t.y) < 0.9 ? Vec3.UnitY : Vec3.UnitX).cross(station.t);
        if (u.lengthSq() < 1e-20)
            u = (Math.abs(station.t.y) < 0.9 ? Vec3.UnitY : Vec3.UnitX).cross(station.t);
        u.normalize();
        frames.push({ u, v: station.t.clone().cross(u).normalize() });
    }
    if (closed && !options.up && !options.ups && !options.right) {
        const first = stations[0],
            last = stations.at(-1)!,
            endU = frames.at(-1)!.u.clone().applyQuat(new Quat().setFromUnitVecs(last.t, first.t)),
            angle = Math.atan2(first.t.dot(endU.clone().cross(frames[0].u)), endU.dot(frames[0].u));
        frames.forEach((frame, i) => {
            frame.u.applyAxisAngle(stations[i].t, (angle * i) / stations.length);
            frame.v.copy(stations[i].t).cross(frame.u).normalize();
        });
    }
    const transform = (ring: Vec3[], i: number) =>
        ring.map((p) => {
            const station = stations[i],
                frame = frames[i],
                offset = frame.u
                    .clone()
                    .multiplyScalar(p.x)
                    .add(frame.v.clone().multiplyScalar(p.y));
            if (station.stretch)
                offset.add(
                    station.stretch
                        .clone()
                        .multiplyScalar(offset.dot(station.stretch) * (station.factor - 1)),
                );
            return station.p.clone().add(offset).add(station.t.clone().multiplyScalar(p.z));
        });
    let shapes = stations.map((_, i) => transform(profile, i)),
        allHoles = stations.map((_, i) => holes.map((r) => transform(r, i)));
    if (!closed && end === EndType.Round) {
        if (holes.length) throw new RangeError('Round end caps require a profile without holes');
        const dome = (i: number, sign: number) =>
            Array.from({ length: segments }, (_, j) => {
                const angle = (((j + 1) / segments) * Math.PI) / 2,
                    scale = j + 1 === segments ? 0 : Math.cos(angle);
                return shapes[i].map((p) =>
                    p
                        .clone()
                        .sub(stations[i].p)
                        .multiplyScalar(scale)
                        .add(stations[i].p)
                        .add(stations[i].t.clone().multiplyScalar(sign * radius * Math.sin(angle))),
                );
            });
        const start = dome(0, -1).reverse(),
            finish = dome(shapes.length - 1, 1);
        shapes = [...start, ...shapes, ...finish];
        allHoles = shapes.map(() => []);
    }
    return linkSides({
        shapes,
        holes: allHoles,
        shapeClosed,
        pathClosed: closed,
        sealStart: options.sealStart ?? end !== EndType.Round,
        sealEnd: options.sealEnd ?? end !== EndType.Round,
        generateUV: options.generateUV ?? options.textureEnable ?? true,
        autoIndex: options.autoIndex,
        index: options.index,
        enableSmooth: options.enableSmooth,
        smoothAngle: options.smoothAngle,
    });
}
export function extrude(options: IExtrudeOptionsEx): IGeometry {
    return sweep(options);
}
export function extrudeNext(options: IExtrudeOptionsNext): IGeometry {
    return sweep(options);
}
/** @deprecated Use extrude with explicit options. */
export function extrude_obsolete<T extends Vec3>(
    shape: ArrayList<T>,
    path: Vec3[] | Path<Vec3>,
    options: IExtrudeOptions = {},
): IGeometry {
    const mesh = extrude({
        shape: shape.array,
        path: path instanceof Path ? path.array : path,
        shapeClosed: options.shapeClosed,
        pathClosed: options.isClosed2,
        sealStart: options.sealStart ?? false,
        sealEnd: options.sealEnd ?? false,
        generateUV: options.textureEnable ?? true,
        smoothAngle: options.smoothAngle,
        normal: options.normal,
        up: options.fixedY ? Vec3.UnitY : undefined,
    });
    if (mesh.uv && options.textureScale)
        mesh.uv = mesh.uv.map(
            (v, i) => v * (i % 2 ? options.textureScale!.y : options.textureScale!.x),
        );
    return mesh;
}
