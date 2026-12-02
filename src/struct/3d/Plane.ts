import { distance as queryGeometryDistance } from '../../alg/query';
import { distanceResult, reverseDistance } from '../../alg/queries';
import { capGeometrySplit, type MeshSplitOptions } from '../../alg/mesh-split';
import type { DistanceResult } from '../../alg/result';
import type { ISplitResult } from '../../alg/split';
import { delta4 } from '../../math/Math';
import { Vec3, v3 } from '../../math/Vec3';
import type { IGeometry } from '../../render/geometry';
import { Orientation } from '../data/type';
import type { GeometryQuery } from './GeometryQuery';
import type { Line } from './Line';
import type { Ray } from './Ray';
import type { Segment } from './Segment';
import { Triangle } from './Triangle';

/** Plane equation: normal.dot(point) + w = 0. */
export class Plane implements GeometryQuery<Plane> {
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

    normal: Vec3;
    w: number;
    constructor(normal: Vec3 = Vec3.UnitZ, w: number = 0) {
        this.normal = normal.clone();
        this.w = w;
        this.validate();
    }
    private validate() {
        if (
            !(this.normal.lengthSq() > 0) ||
            !Number.isFinite(this.normal.lengthSq()) ||
            !Number.isFinite(this.w)
        )
            throw new RangeError('Plane requires a finite non-zero normal and finite w');
    }
    get origin(): Vec3 {
        return this.normal.clone().multiplyScalar(-this.w / this.normal.lengthSq());
    }
    static setFromPointNormal(point: Vec3, normal: Vec3): Plane {
        return new Plane().setFromPointNormal(point, normal);
    }
    setFromPointNormal(point: Vec3, normal: Vec3): this {
        return this.set(normal, -point.dot(normal));
    }
    set(normal: Vec3, w: number): this {
        this.normal.copy(normal);
        this.w = w;
        this.validate();
        return this;
    }
    copy(plane: Plane): this {
        return this.set(plane.normal, plane.w);
    }
    clone(): Plane {
        return new Plane().copy(this);
    }
    setComponents(x: number, y: number, z: number, w: number): this {
        return this.set(v3(x, y, z), w);
    }
    normalize(): this {
        const length = this.normal.length();
        this.validate();
        this.normal.multiplyScalar(1 / length);
        this.w /= length;
        return this;
    }
    setFromThreePoint(a: Vec3, b: Vec3, c: Vec3): this {
        return this.setFromPointNormal(a, b.clone().sub(a).cross(c.clone().sub(a)).normalize());
    }
    negate(): this {
        this.normal.negate();
        this.w = -this.w;
        return this;
    }
    signedDistanceToPoint(point: Vec3): number {
        this.validate();
        return (this.normal.dot(point) + this.w) / this.normal.length();
    }
    frontback(point: Vec3): number {
        const d = this.signedDistanceToPoint(point);
        return Math.abs(d) < delta4 ? 0 : d < 0 ? -1 : 1;
    }
    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distancePlane(this));
    }
    distanceRay(ray: Ray): DistanceResult {
        return reverseDistance(ray.distancePlane(this));
    }
    distanceLine(line: Line): DistanceResult {
        return reverseDistance(line.distancePlane(this));
    }
    distanceSegment(segment: Segment): DistanceResult {
        return reverseDistance(segment.distancePlane(this));
    }
    distanceTriangle(triangle: Triangle): DistanceResult {
        return reverseDistance(triangle.distancePlane(this));
    }
    distancePlane(plane: Plane): DistanceResult {
        const n = this.normal.clone().cross(plane.normal),
            n2 = n.lengthSq();
        if (n2 === 0) return this.origin.distancePlane(plane);
        const point = plane.normal
            .clone()
            .multiplyScalar(-this.w)
            .add(this.normal.clone().multiplyScalar(plane.w))
            .cross(n)
            .multiplyScalar(1 / n2);
        return distanceResult(point, point.clone(), [0, 0]);
    }
    intersectSegmentLw(segment: Segment | Vec3[]): Vec3 | Vec3[] | null {
        const a = segment[0],
            b = segment[1],
            da = this.signedDistanceToPoint(a),
            db = this.signedDistanceToPoint(b);
        if (Math.abs(da) < delta4 && Math.abs(db) < delta4) return [a.clone(), b.clone()];
        if (Math.abs(da) < delta4) return a.clone();
        if (Math.abs(db) < delta4) return b.clone();
        return da < 0 === db < 0 ? null : a.clone().lerp(b, da / (da - db));
    }
    intersectLine(line: Line, result?: Vec3): Vec3 | undefined {
        return line.intersectPlane(this, result);
    }
    intersectRay(ray: Ray, result?: Vec3): Vec3 | undefined {
        return ray.intersectPlane(this, result);
    }
    splitSegment(segment: Segment | Vec3[]) {
        const result = this.splitConvexPolygon([segment[0], segment[1]]),
            hit = this.intersectSegmentLw(segment);
        return { ...result, intersectPoint: hit && !Array.isArray(hit) ? hit : undefined };
    }
    splitTriangle(triangle: Triangle | Vec3[], tolerance = delta4): ISplitResult {
        return this.splitConvexPolygon([triangle[0], triangle[1], triangle[2]], tolerance);
    }
    /** Ordered polygons on either side; cut vertices are included in both. */
    splitConvexPolygon(polygon: Vec3[], tolerance = delta4): ISplitResult {
        if (!Number.isFinite(tolerance) || tolerance <= 0)
            throw new RangeError('Split tolerance must be positive and finite');
        const result: ISplitResult = {
            positive: [],
            negative: [],
            common: [],
            orientation: Orientation.None,
        };
        if (!polygon.length) return result;
        const distances = polygon.map((p) => this.signedDistanceToPoint(p));
        const hasPositive = distances.some((d) => d >= tolerance),
            hasNegative = distances.some((d) => d <= -tolerance);
        result.orientation =
            hasPositive && hasNegative
                ? Orientation.Intersect
                : hasPositive
                  ? Orientation.Positive
                  : hasNegative
                    ? Orientation.Negative
                    : Orientation.Common;
        const pushUnique = (array: Vec3[], point: Vec3) => {
            if (!array.some((p) => p.distanceToSquared(point) < 1e-20)) array.push(point.clone());
        };
        for (let i = 0; i < polygon.length; i++) {
            const a = polygon[i],
                da = distances[i],
                j = (i + 1) % polygon.length,
                db = distances[j];
            if (da > -tolerance && hasPositive) pushUnique(result.positive, a);
            if (da < tolerance && hasNegative) pushUnique(result.negative, a);
            if (Math.abs(da) < tolerance) pushUnique(result.common, a);
            if ((da >= tolerance && db <= -tolerance) || (da <= -tolerance && db >= tolerance)) {
                const hit = a.clone().lerp(polygon[j], da / (da - db));
                pushUnique(result.positive, hit);
                pushUnique(result.negative, hit);
                pushUnique(result.common, hit);
            }
        }
        return result;
    }
    orientationPoint(point: Vec3): Orientation {
        const d = this.signedDistanceToPoint(point);
        return Math.abs(d) < delta4
            ? Orientation.Common
            : d < 0
              ? Orientation.Negative
              : Orientation.Positive;
    }
    /** Split a triangle mesh, interpolating attributes; optional closed manifold caps. */
    static splitGeometry(
        plane: Plane,
        geometry: IGeometry,
        options: MeshSplitOptions = {},
    ): { positive: IGeometry; negative: IGeometry; common: IGeometry } {
        const output = {
            positive: { position: [], index: [] } as IGeometry,
            negative: { position: [], index: [] } as IGeometry,
            common: { position: [], index: [] } as IGeometry,
        };
        const indices =
            geometry.index || Array.from({ length: geometry.position.length / 3 }, (_, i) => i);
        if (indices.length % 3)
            throw new RangeError('Triangle indices must be a multiple of three');
        if (
            geometry.position.length % 3 ||
            !geometry.position.every(Number.isFinite) ||
            indices.some(
                (index) =>
                    !Number.isInteger(index) || index < 0 || index >= geometry.position.length / 3,
            )
        )
            throw new RangeError('Invalid mesh coordinates or indices');
        const channels: Array<['normal' | 'uv' | 'uv2' | 'tangent', number]> = [
            ['normal', 3],
            ['uv', 2],
            ['uv2', 2],
            ['tangent', 4],
        ];
        for (const [channel, dim] of channels)
            if (
                geometry[channel] &&
                geometry[channel]!.length !== (geometry.position.length / 3) * dim
            )
                throw new RangeError(`Invalid ${channel} attribute count`);
        for (let i = 0; i < indices.length; i += 3) {
            const ids = indices.slice(i, i + 3),
                points = ids.map((index) => v3().fromArray(geometry.position, index * 3));
            const triangle = new Triangle(points[0], points[1], points[2]),
                split = plane.splitTriangle(triangle, options.tolerance ?? 1e-8);
            for (const key of ['positive', 'negative', 'common'] as const) {
                const polygon = split[key],
                    target = output[key];
                for (let j = 1; j + 1 < polygon.length; j++)
                    for (const point of [polygon[0], polygon[j], polygon[j + 1]]) {
                        target.index!.push(target.position.length / 3);
                        target.position.push(point.x, point.y, point.z);
                        const weights = point.distanceTriangle(triangle).triangleParameters!;
                        for (const [channel, dim] of channels)
                            if (geometry[channel]) {
                                const values = target[channel] || (target[channel] = []);
                                for (let k = 0; k < dim; k++)
                                    values.push(
                                        ids.reduce(
                                            (sum, index, t) =>
                                                sum +
                                                weights[t] * geometry[channel]![index * dim + k],
                                            0,
                                        ),
                                    );
                            }
                    }
            }
        }
        if (options.cap)
            capGeometrySplit(plane, output.positive, output.negative, options.tolerance);
        return output;
    }
    readonly kind: import('./GeometryQuery').GeometryKind = 'Plane';
    toJSON(): import('./GeometryQuery').GeometryData {
        return { kind: this.kind, vertices: [], normal: this.normal.toArray(), w: this.w };
    }
}
