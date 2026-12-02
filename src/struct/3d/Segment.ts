import {
    linearBox,
    linearDistance,
    linearPlane,
    linearTriangle,
    reverseDistance,
    roundedDistance,
} from '../../alg/queries';
import type { DistanceResult } from '../../alg/result';
import { v3, Vec3 } from '../../math/Vec3';
import type { Box } from './Box';
import type { Capsule } from './Capsule';
import { FixedVertices } from './FixedVertices';
import type { GeometryQuery } from './GeometryQuery';
import type { Line } from './Line';
import type { Plane } from './Plane';
import type { Ray } from './Ray';
import type { Rectangle } from './Rectangle';
import type { Sphere } from './Sphere';
import type { Triangle } from './Triangle';

export class Segment extends FixedVertices implements GeometryQuery<Segment> {
    normal: Vec3 | undefined;
    /**
     * 线段
     * @param  {Point|Vec3} p0
     * @param  {Point|Vec3} p1
     */
    constructor(p0: Vec3 = v3(), p1: Vec3 = v3()) {
        super([p0, p1]);
    }

    set(p0: Vec3, p1: Vec3) {
        p0 = p0.clone();
        p1 = p1.clone();
        this[0].copy(p0);
        this[1].copy(p1);

        return this;
    }

    get center(): Vec3 {
        return this.p0.clone().add(this.p1).multiplyScalar(0.5);
    }
    get extentDirection(): Vec3 {
        return this.p1.clone().sub(this.p0);
    }
    get extentSqr(): number {
        return this.p0.distanceToSquared(this.p1);
    }
    get extent(): number {
        return Math.sqrt(this.extentSqr);
    }
    get direction(): Vec3 {
        return this.extentDirection.normalize();
    }

    get p0() {
        return this[0];
    }

    set p0(v: Vec3) {
        this[0].copy(v);
    }

    get p1() {
        return this[1];
    }

    set p1(v: Vec3) {
        this[1].copy(v);
    }

    offset(distance: number, normal: Vec3 = Vec3.UnitY) {
        const vdir = this.direction.clone().applyAxisAngle(normal, Math.PI / 2);
        vdir.normalize().multiplyScalar(distance);
        this.p0.add(vdir);
        this.p1.add(vdir);

        return this;
    }

    /**
     * 线段到线段的距离
     * @param  {Segment} segment
     */
    distanceSegment(segment: Segment): DistanceResult {
        return linearDistance(
            this.p0,
            this.p1.clone().sub(this.p0),
            0,
            1,
            segment.p0,
            segment.p1.clone().sub(segment.p0),
            0,
            1,
        );
    }

    distancePlane(plane: Plane): DistanceResult {
        return linearPlane(this.p0, this.p1.clone().sub(this.p0), 0, 1, plane);
    }

    //---Intersect--------------------------------------------------------------------------------------------

    intersectSegment(segment: Segment, tolerance: number = 1e-8) {
        const distance = this.distanceSegment(segment);
        const cross = this.p1.clone().sub(this.p0).cross(segment.p1.clone().sub(segment.p0));
        const colinear =
            cross.lengthSq() <= tolerance * tolerance * this.extentSqr * segment.extentSqr &&
            (this.extentSqr > 0
                ? segment.p0.distanceLine({ origin: this.p0, direction: this.direction } as any)
                      .distance! <= tolerance
                : segment.extentSqr > 0
                  ? this.p0.distanceLine({
                        origin: segment.p0,
                        direction: segment.direction,
                    } as any).distance! <= tolerance
                  : this.p0.distanceTo(segment.p0) <= tolerance);
        const intersected = distance.distance! <= tolerance;
        const points: Vec3[] = [];
        if (intersected && colinear) {
            for (const point of [this.p0, this.p1, segment.p0, segment.p1] as Vec3[]) {
                if (
                    point.distanceSegment(this).distance! <= tolerance &&
                    point.distanceSegment(segment).distance! <= tolerance &&
                    !points.some((p) => p.distanceTo(point) <= tolerance)
                )
                    points.push(point.clone());
            }
            points.sort(
                (a, b) =>
                    a.clone().sub(this.p0).dot(this.direction) -
                    b.clone().sub(this.p0).dot(this.direction),
            );
        } else if (intersected) points.push(distance.closests![0].clone());
        return { ...distance, colinear, intersected, points };
    }
    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distanceSegment(this));
    }
    distanceLine(line: Line): DistanceResult {
        return reverseDistance(line.distanceSegment(this));
    }
    distanceRay(ray: Ray): DistanceResult {
        return reverseDistance(ray.distanceSegment(this));
    }
    distanceTriangle(triangle: Triangle): DistanceResult {
        return linearTriangle(this.p0, this.p1.clone().sub(this.p0), 0, 1, triangle);
    }
    intersectPlane(plane: Plane): Vec3 | Vec3[] | null {
        return plane.intersectSegmentLw(this);
    }
    distanceSphere(sphere: Sphere): DistanceResult {
        const axis = reverseDistance(sphere.center.distanceSegment(this));
        return roundedDistance(axis, 0, sphere.radius);
    }
    distanceCapsule(capsule: Capsule): DistanceResult {
        return roundedDistance(this.distanceSegment(capsule), 0, capsule.radius);
    }
    copy(source: Segment): this {
        this.set(source.p0, source.p1);
        return this;
    }
    clone(): Segment {
        return new Segment(this.p0, this.p1);
    }
    readonly kind: import('./GeometryQuery').GeometryKind = 'Segment';
    distanceBox(box: Box): DistanceResult {
        return linearBox(this.p0, this.p1.clone().sub(this.p0), 0, 1, box);
    }
    distanceRectangle(rectangle: Rectangle): DistanceResult {
        return reverseDistance(rectangle.distanceSegment(this));
    }
    toJSON(): import('./GeometryQuery').GeometryData {
        return { kind: this.kind, vertices: this.toArray().map((p) => p.toArray()) };
    }
}

export function segment(p0: Vec3, p1: Vec3) {
    return new Segment(p0, p1);
}
