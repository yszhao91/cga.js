import { linearTriangle, reverseDistance } from '../../alg/queries';
import type { DistanceResult } from '../../alg/result';
import type { Vec3 } from '../../math/Vec3';
import type { Capsule } from './Capsule';
import { FixedVertices } from './FixedVertices';
import type { GeometryQuery } from './GeometryQuery';
import type { Line } from './Line';
import type { Plane } from './Plane';
import type { Ray } from './Ray';
import type { Rectangle } from './Rectangle';
import { Segment } from './Segment';
import type { Sphere } from './Sphere';
export class Triangle extends FixedVertices implements GeometryQuery<Triangle> {
    constructor(a: Vec3, b: Vec3, c: Vec3) {
        super([a, b, c]);
    }

    get p0() {
        return this[0];
    }

    get p1() {
        return this[1];
    }

    get p2() {
        return this[2];
    }

    //---distance--------------------------------------
    distanceTriangle(triangle: Triangle): DistanceResult {
        let best: DistanceResult | undefined;
        for (let i = 0; i < 3; i++) {
            const j = (i + 1) % 3;
            const a = linearTriangle(this[i], this[j].clone().sub(this[i]), 0, 1, triangle);
            const b = linearTriangle(triangle[i], triangle[j].clone().sub(triangle[i]), 0, 1, this);
            const weights = (t: number) => {
                const w = [0, 0, 0];
                w[i] = 1 - t;
                w[j] = t;
                return w;
            };
            a.parameters[0] = weights(a.parameters[0] as number);
            b.parameters[0] = weights(b.parameters[0] as number);
            for (const r of [a, reverseDistance(b)])
                if (!best || r.distanceSqr < best.distanceSqr) best = r;
        }
        best!.triangleParameters = best!.parameters[1] as number[];
        return best!;
    }

    //---intersection-------------------------------------------

    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distanceTriangle(this));
    }
    distanceSegment(segment: Segment): DistanceResult {
        return reverseDistance(segment.distanceTriangle(this));
    }
    distancePlane(plane: Plane): DistanceResult {
        let best: DistanceResult | undefined;
        for (let i = 0; i < 3; i++) {
            const result = new Segment(this[i], this[(i + 1) % 3]).distancePlane(plane);
            if (!best || result.distanceSqr! < best.distanceSqr!) best = result;
        }
        best!.parameters[0] = best!.closests[0].distanceTriangle(this).triangleParameters!;
        return best!;
    }
    set(a: Vec3, b: Vec3, c: Vec3): this {
        this[0].copy(a);
        this[1].copy(b);
        this[2].copy(c);
        return this;
    }
    copy(source: Triangle): this {
        return this.set(source[0], source[1], source[2]);
    }
    clone(): Triangle {
        return new Triangle(this[0], this[1], this[2]);
    }
    distanceLine(line: Line): DistanceResult {
        return reverseDistance(line.distanceTriangle(this));
    }
    distanceRay(ray: Ray): DistanceResult {
        return reverseDistance(ray.distanceTriangle(this));
    }
    readonly kind: import('./GeometryQuery').GeometryKind = 'Triangle';
    distanceSphere(sphere: Sphere): DistanceResult {
        return reverseDistance(sphere.distanceTriangle(this));
    }
    distanceCapsule(capsule: Capsule): DistanceResult {
        return reverseDistance(capsule.distanceTriangle(this));
    }
    distanceRectangle(rectangle: Rectangle): DistanceResult {
        return reverseDistance(rectangle.distanceTriangle(this));
    }
    toJSON(): import('./GeometryQuery').GeometryData {
        return { kind: this.kind, vertices: this.toArray().map((p) => p.toArray()) };
    }
}
