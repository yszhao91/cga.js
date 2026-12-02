import { distance as queryGeometryDistance } from '../../alg/query';
import { distanceResult, reverseDistance, roundedDistance } from '../../alg/queries';
import type { DistanceResult } from '../../alg/result';
import type { Mat4 } from '../../math/Mat4';
import { v3, type Vec3 } from '../../math/Vec3';
import type { Box } from './Box';
import type { Capsule } from './Capsule';
import type { GeometryQuery } from './GeometryQuery';
import type { Line } from './Line';
import type { Plane } from './Plane';
import type { Ray } from './Ray';
import type { Rectangle } from './Rectangle';
import type { Segment } from './Segment';
import type { Triangle } from './Triangle';

export class Sphere implements GeometryQuery<Sphere> {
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

    applyMat4(mat: Mat4) {
        const e = mat.elements;
        if (e[3] !== 0 || e[7] !== 0 || e[11] !== 0 || e[15] !== 1)
            throw new RangeError('Sphere requires an affine transform');
        const x = v3(e[0], e[1], e[2]),
            y = v3(e[4], e[5], e[6]),
            z = v3(e[8], e[9], e[10]);
        const sum = x.lengthSq() + y.lengthSq() + z.lengthSq();
        const orthogonal =
            Math.max(Math.abs(x.dot(y)), Math.abs(y.dot(z)), Math.abs(z.dot(x))) <= 1e-14 * sum;
        this.center.applyMat4(mat);
        this.radius *= orthogonal ? mat.getMaxScaleOnAxis() : Math.sqrt(sum);
        return this;
    }

    center: Vec3;
    radius: number;
    constructor(center: Vec3 = v3(), radius: number = 0) {
        this.center = center.clone();
        this.radius = radius;
        this.set(center, radius);
    }

    setComponents(cx: number, cy: number, cz: number, radius: number) {
        return this.set(v3(cx, cy, cz), radius);
    }

    copy(sphere: Sphere) {
        return this.set(sphere.center, sphere.radius);
    }

    clone(): Sphere {
        return new Sphere().copy(this);
    }
    set(center: Vec3, radius: number): this {
        if (radius < 0 || !Number.isFinite(radius))
            throw new RangeError('Radius must be finite and non-negative');
        this.center.copy(center);
        this.radius = radius;
        return this;
    }
    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distanceSphere(this));
    }
    distanceLine(line: Line): DistanceResult {
        return reverseDistance(line.distanceSphere(this));
    }
    distanceRay(ray: Ray): DistanceResult {
        return reverseDistance(ray.distanceSphere(this));
    }
    distanceSegment(segment: Segment): DistanceResult {
        return reverseDistance(segment.distanceSphere(this));
    }
    distancePlane(plane: Plane): DistanceResult {
        return roundedDistance(this.center.distancePlane(plane), this.radius, 0);
    }
    distanceTriangle(triangle: Triangle): DistanceResult {
        return roundedDistance(this.center.distanceTriangle(triangle), this.radius, 0);
    }
    distanceSphere(sphere: Sphere): DistanceResult {
        return roundedDistance(
            distanceResult(this.center.clone(), sphere.center.clone()),
            this.radius,
            sphere.radius,
        );
    }
    distanceCapsule(capsule: Capsule): DistanceResult {
        return roundedDistance(this.center.distanceSegment(capsule), this.radius, capsule.radius);
    }
    containsPoint(point: Vec3): boolean {
        return this.center.distanceToSquared(point) <= this.radius * this.radius;
    }
    readonly kind: import('./GeometryQuery').GeometryKind = 'Sphere';
    distanceBox(box: Box): DistanceResult {
        return reverseDistance(box.distanceSphere(this));
    }
    distanceRectangle(rectangle: Rectangle): DistanceResult {
        return roundedDistance(this.center.distanceRectangle(rectangle), this.radius, 0);
    }
    toJSON(): import('./GeometryQuery').GeometryData {
        return { kind: this.kind, vertices: [this.center.toArray()], radius: this.radius };
    }
}
