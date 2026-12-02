import { distance as queryGeometryDistance } from '../../alg/query';
import { diskDistance, type CurvedQueryOptions } from '../../alg/curved';
import { reverseDistance } from '../../alg/queries';
import type { DistanceResult } from '../../alg/result';
import { Vec3 } from '../../math/Vec3';
import type { GeometryQuery } from './GeometryQuery';

export class Disk implements GeometryQuery<Disk> {
    queryCurved(other: GeometryQuery<any>, options: CurvedQueryOptions = {}) {
        return diskDistance(this, other, options);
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

    center: Vec3;
    normal: Vec3;
    radius: number;
    w: number;
    constructor(center: Vec3, radius: number, normal: Vec3 = Vec3.UnitY) {
        this.center = center.clone();
        this.normal = normal.clone().normalize();
        this.radius = radius || 0;
        this.w = -this.normal.dot(center);
        this.set(center, radius, normal);
    }

    area() {
        return Math.PI * this.radius * this.radius;
    }
    set(center: Vec3, radius: number, normal: Vec3 = this.normal): this {
        if (
            radius < 0 ||
            !Number.isFinite(radius) ||
            !Number.isFinite(normal.lengthSq()) ||
            !normal.lengthSq() ||
            ![center.x, center.y, center.z].every(Number.isFinite)
        )
            throw new RangeError('Disk requires non-negative radius and non-zero normal');
        this.center.copy(center);
        this.normal.copy(normal).normalize();
        this.radius = radius;
        this.w = -this.normal.dot(center);
        return this;
    }
    copy(source: Disk): this {
        return this.set(source.center, source.radius, source.normal);
    }
    clone(): Disk {
        return new Disk(this.center, this.radius, this.normal);
    }
    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distanceDisk(this));
    }
    readonly kind: import('./GeometryQuery').GeometryKind = 'Disk';
    toJSON(): import('./GeometryQuery').GeometryData {
        return {
            kind: this.kind,
            vertices: [this.center.toArray()],
            normal: this.normal.toArray(),
            radius: this.radius,
        };
    }
}

export function disk(center: Vec3, radius: number, normal: Vec3) {
    return new Disk(center, radius, normal);
}
