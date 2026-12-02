import { distance as queryGeometryDistance } from '../../alg/query';
import { EndType, JoinType } from '../data/extrusion';
import { cleanPolygon, offsetPaths, simplifyPolygon } from '../../alg/planar';
import { reverseDistance } from '../../alg/queries';
import type { DistanceResult } from '../../alg/result';
import { Vec3 } from '../../math/Vec3';
import { ArrayList } from '../data/ArrayList';
import type { GeometryKind, GeometryQuery } from './GeometryQuery';
import type { Polygon } from './Polygon';
import { Segment } from './Segment';

export enum ClipType {
    Intersection = 0,
    Union = 1,
    Difference = 2,
    Xor = 3,
}
/**
 *  线段正反原则：右手坐标系中，所在平面为XZ平面，把指向方向看着负Z轴，x正为正方向，x负为负方向
 */
export class Polyline<T> extends ArrayList<T> implements GeometryQuery<Polyline<T>> {
    queryCompound(
        other: GeometryQuery<any>,
        options: import('../../alg/curved').CurvedQueryOptions = {},
    ): DistanceResult {
        const points = this.array as unknown as Vec3[];
        if (!points.length) throw new RangeError('Cannot query an empty polyline');
        if (points.length === 1) return queryGeometryDistance(points[0], other, options);
        let best: DistanceResult | undefined;
        for (let i = 1; i < points.length; i++) {
            const result = queryGeometryDistance(
                new Segment(points[i - 1], points[i]),
                other,
                options,
            );
            result.parameters[0] = [i - 1, result.parameters[0] as number];
            if (!best || result.distance < best.distance) best = result;
        }
        return best!;
    }
    queryDistance(
        other: import('../../struct/3d/GeometryQuery').GeometryQuery<any>,
        options: import('../../alg/curved').CurvedQueryOptions = {},
    ): import('../../alg/result').DistanceResult {
        return queryGeometryDistance(
            this as unknown as import('../../struct/3d/GeometryQuery').GeometryQuery<any>,
            other,
            options,
        );
    }

    readonly kind: GeometryKind = 'Polyline';
    isCoPlanar: boolean;
    isPolyline: boolean = true;
    normal: Vec3;
    constructor(vs?: Array<T> | Polyline<T> | Polygon<T>, normal: Vec3 = Vec3.UnitY) {
        super(vs);
        this.normal = normal.clone().normalize();
        this.isCoPlanar = true;
    }

    static CleanPolygon(points: Vec3[], delta: number = 1e-6): Vec3[] {
        return cleanPolygon(points, delta);
    }
    static OffsetPaths(
        paths: Vec3[][],
        delta: number,
        jointype: JoinType = JoinType.Square,
        endtype: EndType = EndType.etClosedPolygon,
        limit: number = 2,
    ): Vec3[][] {
        return offsetPaths(paths, delta, undefined, jointype, endtype, limit);
    }

    //转化为简单多边形  (无重复点，无相交的边 )不自交多边形
    static SimplifyPolygon(points: Vec3[]): Vec3[][] {
        return simplifyPolygon(points);
    }

    /**
     * 偏移
     * @param {Number} distance  偏移距离  
     * @param {Vector3} normal  折线所在平面法线
     */
    offset(
        distance: number,
        normal: Vec3 = this.normal,
        endtype: EndType = EndType.Butt,
        jointype: JoinType = JoinType.Miter,
    ): Polyline<T> {
        if (this.length < 2) return new Polyline<T>();
        const rings = offsetPaths([this.array as any], distance, normal, jointype, endtype);
        if (rings.length > 1)
            throw new RangeError('Offset produced multiple contours; use offsetPaths');
        return new Polyline<T>((rings[0] || []) as any, normal);
    }

    /**
     * 圆角   将折线拐点圆角化
     * @param {Number} useDistance 圆角段距离
     * @param {Number} segments 分切割段数
     */
    corner(useDistance: number, normal: Vec3 = this.normal): Polyline<T> {
        if (useDistance < 0) throw new RangeError('Corner distance must be non-negative');
        if (this.length < 3 || useDistance === 0) return this.clone();
        const points: Vec3[] = [(this.first as any).clone()];
        for (let i = 1; i < this.length - 1; i++) {
            const a: Vec3 = this.get(i - 1),
                p: Vec3 = this.get(i),
                b: Vec3 = this.get(i + 1),
                u = a.clone().sub(p),
                v = b.clone().sub(p);
            const d = Math.min(useDistance, u.length() / 2, v.length() / 2);
            u.normalize();
            v.normalize();
            const angle = u.angleTo(v);
            if (!d || Math.abs(Math.sin(angle)) < 1e-10) {
                points.push(p.clone());
                continue;
            }
            const radius = d * Math.tan(angle / 2),
                center = p.clone().add(
                    u
                        .clone()
                        .add(v)
                        .normalize()
                        .multiplyScalar(d / Math.cos(angle / 2)),
                );
            const first = p.clone().add(u.clone().multiplyScalar(d)),
                last = p.clone().add(v.clone().multiplyScalar(d));
            const start = first.clone().sub(center),
                end = last.clone().sub(center),
                axis = start.clone().cross(end).normalize();
            const sweep = start.angleTo(end);
            for (let j = 0; j <= 8; j++)
                points.push(
                    start
                        .clone()
                        .applyAxisAngle(axis, (sweep * j) / 8)
                        .add(center),
                );
        }
        points.push(this.last.clone());
        return new Polyline<T>(points as any, normal);
    }

    set(points: T[]): this {
        this.array = points.map((p) => (p as any).clone());
        return this;
    }
    copy(source: Polyline<T>): this {
        this.normal.copy(source.normal);
        return this.set(source.array);
    }
    clone(): this {
        return new (this.constructor as any)(
            this.array.map((p) => (p as any).clone()),
            this.normal.clone(),
        );
    }
    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distancePolyline(this as any));
    }
    toJSON(): import('./GeometryQuery').GeometryData {
        return {
            kind: this.kind,
            vertices: this.array.map((p) => (p as any).toArray()),
            normal: this.normal.toArray(),
        };
    }
}
