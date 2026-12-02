import { distance as queryGeometryDistance } from '../../alg/query';
import {
    linearBox,
    linearDistance,
    linearPlane,
    linearTriangle,
    polylineDistance,
    reverseDistance,
    roundedDistance,
} from '../../alg/queries';
import type { DistanceResult } from '../../alg/result';
import { v3, Vec3 } from '../../math/Vec3';
import type { Box } from './Box';
import type { Capsule } from './Capsule';
import type { GeometryQuery } from './GeometryQuery';
import type { Plane } from './Plane';
import type { Polyline } from './Polyline';
import type { Ray } from './Ray';
import type { Rectangle } from './Rectangle';
import { Segment } from './Segment';
import type { Sphere } from './Sphere';
import type { Triangle } from './Triangle';

export class Line implements GeometryQuery<Line> {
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

    direction: Vec3;
    constructor(
        public origin: Vec3 = v3(),
        public end: Vec3 = v3(),
    ) {
        this.origin = origin.clone();
        this.end = end.clone();
        this.direction = this.end.clone().sub(this.origin).normalize();
    }

    set(origin: Vec3, end: Vec3) {
        origin = origin.clone();
        end = end.clone();
        this.origin.copy(origin);
        this.end.copy(end);
        this.direction.subVecs(end, origin).normalize();
        return this;
    }

    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distanceLine(this));
    }

    distanceSegment(segment: Segment): DistanceResult {
        return linearDistance(
            this.origin,
            this.direction,
            -Infinity,
            Infinity,
            segment.p0,
            segment.p1.clone().sub(segment.p0),
            0,
            1,
        );
    }

    //---距离-------------
    /**
     * 直线到直线的距离
     * 参数与最近点顺序一致
     * @param  {Line} line
     */
    distanceLine(line: Line): DistanceResult {
        return linearDistance(
            this.origin,
            this.direction,
            -Infinity,
            Infinity,
            line.origin,
            line.direction,
            -Infinity,
            Infinity,
        );
    }

    /**
     * 直线与射线的距离
     * @param {Ray} ray
     */
    distanceRay(ray: Ray): DistanceResult {
        return linearDistance(
            this.origin,
            this.direction,
            -Infinity,
            Infinity,
            ray.origin,
            ray.direction,
            0,
            Infinity,
        );
    }

    /**
     *
     * @param triangle
     */
    distanceTriangle(triangle: Triangle): DistanceResult {
        const result = linearTriangle(this.origin, this.direction, -Infinity, Infinity, triangle);
        result.lineParameter = result.parameters[0] as number;
        return result;
    }

    distancePolyline(polyline: Polyline<Vec3> | Vec3[]): DistanceResult {
        return polylineDistance(Array.isArray(polyline) ? polyline : polyline.array, (a, b) =>
            this.distanceSegment(new Segment(a, b)),
        );
    }

    //---intersect--------------------------

    /**
     * 线与平面相交
     * @param plane
     * @param result
     */
    intersectPlane(plane: Plane, result: Vec3 = new Vec3()): Vec3 | undefined {
        const denominator = plane.normal.dot(this.direction);
        if (denominator === 0)
            return Math.abs(plane.signedDistanceToPoint(this.origin)) < 1e-10
                ? result.copy(this.origin)
                : undefined;
        return result
            .copy(this.direction)
            .multiplyScalar(-(plane.normal.dot(this.origin) + plane.w) / denominator)
            .add(this.origin);
    }

    distancePlane(plane: Plane): DistanceResult {
        return linearPlane(this.origin, this.direction, -Infinity, Infinity, plane);
    }
    distanceSphere(sphere: Sphere): DistanceResult {
        const axis = reverseDistance(sphere.center.distanceLine(this));
        return roundedDistance(axis, 0, sphere.radius);
    }
    distanceCapsule(capsule: Capsule): DistanceResult {
        return roundedDistance(this.distanceSegment(capsule), 0, capsule.radius);
    }
    copy(source: Line): this {
        this.set(source.origin, source.end);
        return this;
    }
    clone(): Line {
        return new Line(this.origin, this.end);
    }
    readonly kind: import('./GeometryQuery').GeometryKind = 'Line';
    distanceBox(box: Box): DistanceResult {
        return linearBox(this.origin, this.direction, -Infinity, Infinity, box);
    }
    distanceRectangle(rectangle: Rectangle): DistanceResult {
        return reverseDistance(rectangle.distanceLine(this));
    }
    toJSON(): import('./GeometryQuery').GeometryData {
        return { kind: this.kind, vertices: [this.origin.toArray(), this.end.toArray()] };
    }
}

export function line(start?: Vec3, end?: Vec3) {
    return new Line(start, end);
}
