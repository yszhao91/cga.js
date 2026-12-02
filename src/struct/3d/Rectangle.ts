import { reverseDistance } from '../../alg/queries';
import type { DistanceResult } from '../../alg/result';
import type { Vec3 } from '../../math/Vec3';
import { FixedVertices } from './FixedVertices';
import type { GeometryQuery } from './GeometryQuery';
import type { Line } from './Line';
import type { Plane } from './Plane';
import type { Ray } from './Ray';
import type { Segment } from './Segment';
import { Triangle } from './Triangle';
export class Rectangle extends FixedVertices implements GeometryQuery<Rectangle> {
    constructor(a: Vec3, b: Vec3, c: Vec3, d: Vec3 = a.clone().add(c).sub(b)) {
        super([a, b, c, d]);
    }
    set(a: Vec3, b: Vec3, c: Vec3, d: Vec3 = a.clone().add(c).sub(b)): this {
        const points = [a, b, c, d].map((point) => point.clone());
        points.forEach((point, i) => this[i].copy(point));
        return this;
    }
    get center(): Vec3 {
        return this[0].clone().add(this[2]).multiplyScalar(0.5);
    }
    get axis(): Vec3[] {
        return [this[1].clone().sub(this[0]).normalize(), this[3].clone().sub(this[0]).normalize()];
    }
    get extent(): number[] {
        return [this[0].distanceTo(this[1]) / 2, this[0].distanceTo(this[3]) / 2];
    }
    copy(source: Rectangle): this {
        return this.set(source[0], source[1], source[2], source[3]);
    }
    clone(): Rectangle {
        return new Rectangle(this[0], this[1], this[2], this[3]);
    }
    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distanceRectangle(this));
    }
    private query(query: (triangle: Triangle) => DistanceResult): DistanceResult {
        const a = query(new Triangle(this[0], this[1], this[2])),
            b = query(new Triangle(this[0], this[2], this[3]));
        const result = a.distanceSqr <= b.distanceSqr ? a : b;
        const local = result.closests[0].clone().sub(this.center);
        result.parameters[0] = [local.dot(this.axis[0]), local.dot(this.axis[1])];
        return result;
    }
    distanceLine(line: Line): DistanceResult {
        return this.query((t) => reverseDistance(line.distanceTriangle(t)));
    }
    distanceRay(ray: Ray): DistanceResult {
        return this.query((t) => reverseDistance(ray.distanceTriangle(t)));
    }
    distanceSegment(segment: Segment): DistanceResult {
        return this.query((t) => reverseDistance(segment.distanceTriangle(t)));
    }
    distanceTriangle(triangle: Triangle): DistanceResult {
        return this.query((t) => t.distanceTriangle(triangle));
    }
    distancePlane(plane: Plane): DistanceResult {
        return this.query((t) => t.distancePlane(plane));
    }
    distanceRectangle(rectangle: Rectangle): DistanceResult {
        return this.query((t) => reverseDistance(rectangle.distanceTriangle(t)));
    }
    readonly kind: import('./GeometryQuery').GeometryKind = 'Rectangle';
    toJSON(): import('./GeometryQuery').GeometryData {
        return { kind: this.kind, vertices: this.toArray().map((p) => p.toArray()) };
    }
}
