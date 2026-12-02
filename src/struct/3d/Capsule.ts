import { reverseDistance, roundedDistance } from '../../alg/queries';
import type { DistanceResult } from '../../alg/result';
import type { Vec3 } from '../../math/Vec3';
import type { Box } from './Box';
import type { GeometryQuery } from './GeometryQuery';
import type { Line } from './Line';
import type { Plane } from './Plane';
import type { Ray } from './Ray';
import type { Rectangle } from './Rectangle';
import { Segment } from './Segment';
import type { Sphere } from './Sphere';
import type { Triangle } from './Triangle';

export class Capsule extends Segment implements GeometryQuery<Capsule> {
    /**
     * 胶囊体
     * @param {Point|Vec3} p0 点0
     * @param {Point|Vec3} p1 点1
     * @param {Number} radius  半径
     */
    constructor(
        p0: Vec3,
        p1: Vec3,
        public radius: number = 0,
    ) {
        super(p0, p1);
        this.set(p0, p1, radius);
    }

    //距离
    copy(source: Capsule): this {
        super.copy(source);
        this.radius = source.radius;
        return this;
    }
    clone(): Capsule {
        return new Capsule(this.p0, this.p1, this.radius);
    }
    set(p0: Vec3, p1: Vec3, radius: number = this.radius): this {
        if (radius < 0 || !Number.isFinite(radius))
            throw new RangeError('Radius must be finite and non-negative');
        super.set(p0, p1);
        this.radius = radius;
        return this;
    }
    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distanceCapsule(this));
    }
    distanceSphere(sphere: Sphere): DistanceResult {
        return reverseDistance(sphere.distanceCapsule(this));
    }
    distanceCapsule(capsule: Capsule): DistanceResult {
        return roundedDistance(super.distanceSegment(capsule), this.radius, capsule.radius);
    }
    distanceSegment(segment: Segment): DistanceResult {
        return roundedDistance(super.distanceSegment(segment), this.radius, 0);
    }
    distanceLine(line: Line): DistanceResult {
        return reverseDistance(line.distanceCapsule(this));
    }
    distanceRay(ray: Ray): DistanceResult {
        return reverseDistance(ray.distanceCapsule(this));
    }
    distancePlane(plane: Plane): DistanceResult {
        return roundedDistance(super.distancePlane(plane), this.radius, 0);
    }
    distanceTriangle(triangle: Triangle): DistanceResult {
        return roundedDistance(super.distanceTriangle(triangle), this.radius, 0);
    }
    containsPoint(point: Vec3): boolean {
        return point.distanceSegment(this).distance! <= this.radius;
    }

    readonly kind: import('./GeometryQuery').GeometryKind = 'Capsule';
    distanceBox(box: Box): DistanceResult {
        return reverseDistance(box.distanceCapsule(this));
    }
    distanceRectangle(rectangle: Rectangle): DistanceResult {
        return reverseDistance(
            roundedDistance(
                rectangle.distanceSegment(new Segment(this.p0, this.p1)),
                0,
                this.radius,
            ),
        );
    }
    toJSON(): import('./GeometryQuery').GeometryData {
        return {
            kind: this.kind,
            vertices: this.toArray().map((p) => p.toArray()),
            radius: this.radius,
        };
    }
}
