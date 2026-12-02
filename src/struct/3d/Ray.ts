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
import { Vec3 } from '../../math/Vec3';
import type { Box } from './Box';
import type { Capsule } from './Capsule';
import type { GeometryQuery } from './GeometryQuery';
import type { Line } from './Line';
import type { Plane } from './Plane';
import type { Polyline } from './Polyline';
import type { Rectangle } from './Rectangle';
import { Segment } from './Segment';
import type { Sphere } from './Sphere';
import type { Triangle } from './Triangle';

export class Ray implements GeometryQuery<Ray> {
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

    origin: Vec3;
    direction: Vec3;
    constructor(origin: Vec3, direction: Vec3) {
        this.origin = origin.clone();
        this.direction = direction.clone().normalize();
    }

    /**
     * 射线到射线的距离
     * @param  {Ray} ray
     */
    distanceRay(ray: Ray): DistanceResult {
        return linearDistance(
            this.origin,
            this.direction,
            0,
            Infinity,
            ray.origin,
            ray.direction,
            0,
            Infinity,
        );
    }

    /**
     * 射线到线段的距离
     * @param segment
     */
    distanceSegment(segment: Segment): DistanceResult {
        return linearDistance(
            this.origin,
            this.direction,
            0,
            Infinity,
            segment.p0,
            segment.p1.clone().sub(segment.p0),
            0,
            1,
        );
    }

    distanceTriangle(triangle: Triangle): DistanceResult {
        const result = linearTriangle(this.origin, this.direction, 0, Infinity, triangle);
        result.rayParameter = result.parameters[0] as number;
        return result;
    }

    /** @deprecated Use distancePolyline. */
    distancePloyline(polyline: Polyline<Vec3> | Vec3[]): DistanceResult {
        return this.distancePolyline(polyline);
    }
    distancePolyline(polyline: Polyline<Vec3> | Vec3[]): DistanceResult {
        return polylineDistance(Array.isArray(polyline) ? polyline : polyline.array, (a, b) =>
            this.distanceSegment(new Segment(a, b)),
        );
    }
    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distanceRay(this));
    }
    intersectPlane(plane: Plane, result: Vec3 = new Vec3()): Vec3 | undefined {
        const denominator = plane.normal.dot(this.direction);
        if (denominator === 0)
            return Math.abs(plane.signedDistanceToPoint(this.origin)) < 1e-10
                ? result.copy(this.origin)
                : undefined;
        const t = -(plane.normal.dot(this.origin) + plane.w) / denominator;
        return t >= 0 ? result.copy(this.direction).multiplyScalar(t).add(this.origin) : undefined;
    }
    distancePlane(plane: Plane): DistanceResult {
        return linearPlane(this.origin, this.direction, 0, Infinity, plane);
    }
    distanceSphere(sphere: Sphere): DistanceResult {
        const axis = reverseDistance(sphere.center.distanceRay(this));
        return roundedDistance(axis, 0, sphere.radius);
    }
    distanceCapsule(capsule: Capsule): DistanceResult {
        return roundedDistance(this.distanceSegment(capsule), 0, capsule.radius);
    }
    set(origin: Vec3, direction: Vec3): this {
        this.origin.copy(origin);
        this.direction.copy(direction).normalize();
        return this;
    }
    copy(source: Ray): this {
        return this.set(source.origin, source.direction);
    }
    clone(): Ray {
        return new Ray(this.origin, this.direction);
    }
    distanceLine(line: Line): DistanceResult {
        return reverseDistance(line.distanceRay(this));
    }
    readonly kind: import('./GeometryQuery').GeometryKind = 'Ray';
    distanceBox(box: Box): DistanceResult {
        return linearBox(this.origin, this.direction, 0, Infinity, box);
    }
    distanceRectangle(rectangle: Rectangle): DistanceResult {
        return reverseDistance(rectangle.distanceRay(this));
    }
    toJSON(): import('./GeometryQuery').GeometryData {
        return { kind: this.kind, vertices: [this.origin.toArray(), this.direction.toArray()] };
    }
}
