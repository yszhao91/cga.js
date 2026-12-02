import { distance as queryGeometryDistance } from '../../alg/query';
import { distanceResult, reverseDistance, roundedDistance } from '../../alg/queries';
import type { DistanceResult } from '../../alg/result';
import type { Capsule } from './Capsule';
import type { GeometryQuery } from './GeometryQuery';
import type { Line } from './Line';
import type { Plane } from './Plane';
import type { Ray } from './Ray';
import type { Rectangle } from './Rectangle';
import { Segment } from './Segment';
import type { Sphere } from './Sphere';
import { Triangle } from './Triangle';

import { v3, Vec3 } from '../../math/Vec3';
import type { BufferAttribute } from '../../render/bufferAttribute';

const _vector = new Vec3();

export class Box implements GeometryQuery<Box> {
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

    min: Vec3;
    max: Vec3;
    _center: Vec3 = v3();
    constructor(
        min: Vec3 = v3(Infinity, Infinity, Infinity),
        max: Vec3 = v3(-Infinity, -Infinity, -Infinity),
    ) {
        this.min = min.clone();
        this.max = max.clone();
        // if (points) {
        //     this.setFromPoints(points);
        // }
    }

    get center() {
        return this.getCenter(this._center);
    }

    /**
     *
     * @param {Array<Vec3>} points
     */
    setFromPoints(points: any) {
        this.min.set(Infinity, Infinity, Infinity);
        this.max.set(-Infinity, -Infinity, -Infinity);
        this.expand(...points);
        return this;
    }

    expand(...points: any[]) {
        for (let i = 0; i < points.length; i++) {
            const point = points[i];
            this.min.min(point);
            this.max.max(point);
        }
        return this;
    }

    makeEmpty() {
        this.min.x = this.min.y = this.min.z = +Infinity;
        this.max.x = this.max.y = this.max.z = -Infinity;

        return this;
    }
    clone(): Box {
        return new Box().copy(this);
    }
    copy(box: Box): this {
        this.min.copy(box.min);
        this.max.copy(box.max);

        return this;
    }
    setFromCenterAndSize(center: Vec3, size: Vec3) {
        const halfSize = _vector.copy(size).multiplyScalar(0.5);

        this.min.copy(center).sub(halfSize);
        this.max.copy(center).add(halfSize);

        return this;
    }

    setFromBufferAttribute(attribute: BufferAttribute) {
        let minX = +Infinity;
        let minY = +Infinity;
        let minZ = +Infinity;

        let maxX = -Infinity;
        let maxY = -Infinity;
        let maxZ = -Infinity;

        for (let i = 0, l = attribute.count; i < l; i++) {
            const x = attribute.getX(i);
            const y = attribute.getY(i);
            const z = attribute.getZ(i);

            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (z < minZ) minZ = z;

            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
            if (z > maxZ) maxZ = z;
        }

        this.min.set(minX, minY, minZ);
        this.max.set(maxX, maxY, maxZ);

        return this;
    }
    expandByPoint(point: Vec3) {
        this.min.min(point);
        this.max.max(point);

        return this;
    }

    isEmpty() {
        return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
    }

    getCenter(target: Vec3): Vec3 {
        if (target === undefined) {
            console.warn('THREE.Box3: .getCenter() target is now required');
            target = new Vec3();
        }

        return this.isEmpty()
            ? target.set(0, 0, 0)
            : target.addVecs(this.min, this.max).multiplyScalar(0.5);
    }
    set(min: Vec3, max: Vec3): this {
        this.min.copy(min);
        this.max.copy(max);
        return this;
    }
    containsPoint(point: Vec3): boolean {
        return (
            !this.isEmpty() &&
            point.x >= this.min.x &&
            point.x <= this.max.x &&
            point.y >= this.min.y &&
            point.y <= this.max.y &&
            point.z >= this.min.z &&
            point.z <= this.max.z
        );
    }
    distancePoint(point: Vec3): DistanceResult {
        if (this.isEmpty()) throw new RangeError('Cannot query an empty box');
        return distanceResult(point.clone().clamp(this.min, this.max), point.clone(), [0, 0]);
    }
    distanceBox(box: Box): DistanceResult {
        if (this.isEmpty() || box.isEmpty()) throw new RangeError('Cannot query an empty box');
        const a = v3(),
            b = v3();
        for (const axis of ['x', 'y', 'z'] as const) {
            a[axis] = Math.max(this.min[axis], Math.min(this.max[axis], box.min[axis]));
            b[axis] = Math.max(box.min[axis], Math.min(box.max[axis], a[axis]));
        }
        return distanceResult(a, b, [0, 0]);
    }
    readonly kind: import('./GeometryQuery').GeometryKind = 'Box';
    distanceLine(line: Line): DistanceResult {
        return reverseDistance(line.distanceBox(this));
    }
    distanceRay(ray: Ray): DistanceResult {
        return reverseDistance(ray.distanceBox(this));
    }
    distanceSegment(segment: Segment): DistanceResult {
        return reverseDistance(segment.distanceBox(this));
    }
    distanceSphere(sphere: Sphere): DistanceResult {
        return roundedDistance(this.distancePoint(sphere.center), 0, sphere.radius);
    }
    distanceCapsule(capsule: Capsule): DistanceResult {
        return roundedDistance(
            reverseDistance(new Segment(capsule.p0, capsule.p1).distanceBox(this)),
            0,
            capsule.radius,
        );
    }
    distancePlane(plane: Plane): DistanceResult {
        if (this.isEmpty()) throw new RangeError('Cannot query an empty box');
        const lo = this.min.clone(),
            hi = this.max.clone();
        for (const axis of ['x', 'y', 'z'] as const)
            if (plane.normal[axis] < 0) {
                lo[axis] = this.max[axis];
                hi[axis] = this.min[axis];
            }
        return new Segment(lo, hi).distancePlane(plane);
    }
    distanceTriangle(triangle: Triangle): DistanceResult {
        if (this.isEmpty()) throw new RangeError('Cannot query an empty box');
        for (const point of [triangle[0], triangle[1], triangle[2]])
            if (this.containsPoint(point)) return distanceResult(point.clone(), point.clone());
        const corners: Vec3[] = [];
        for (let i = 0; i < 8; i++)
            corners.push(
                v3(
                    i & 1 ? this.max.x : this.min.x,
                    i & 2 ? this.max.y : this.min.y,
                    i & 4 ? this.max.z : this.min.z,
                ),
            );
        let best: DistanceResult | undefined;
        for (const [a, b, c] of [
            [0, 1, 3],
            [0, 3, 2],
            [4, 6, 7],
            [4, 7, 5],
            [0, 4, 5],
            [0, 5, 1],
            [2, 3, 7],
            [2, 7, 6],
            [0, 2, 6],
            [0, 6, 4],
            [1, 5, 7],
            [1, 7, 3],
        ]) {
            const result = new Triangle(corners[a], corners[b], corners[c]).distanceTriangle(
                triangle,
            );
            if (!best || result.distanceSqr < best.distanceSqr) best = result;
        }
        return best!;
    }
    distanceRectangle(rectangle: Rectangle): DistanceResult {
        const a = this.distanceTriangle(new Triangle(rectangle[0], rectangle[1], rectangle[2])),
            b = this.distanceTriangle(new Triangle(rectangle[0], rectangle[2], rectangle[3]));
        return a.distanceSqr <= b.distanceSqr ? a : b;
    }
    toJSON(): import('./GeometryQuery').GeometryData {
        return this.isEmpty()
            ? { kind: this.kind, vertices: [], empty: true }
            : { kind: this.kind, vertices: [this.min.toArray(), this.max.toArray()] };
    }
}
