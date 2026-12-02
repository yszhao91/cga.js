import { recognitionPlane } from '../../alg/common';
import { offsetPaths } from '../../alg/planar';
import { type DistanceResult } from '../../alg/result';
import { Vec3 } from '../../math/Vec3';
import { Polyline } from './Polyline';
import { Segment } from './Segment';

export class Polygon<T> extends Polyline<T> {
    readonly kind: import('./GeometryQuery').GeometryKind = 'Polygon';
    isPolygon: boolean = true;
    constructor(vs?: any[], normal: Vec3 = Vec3.UnitY) {
        super(vs, normal);
    }

    offset(distance: number, normal?: Vec3): Polygon<T> {
        if (this.length < 3) return new Polygon<T>();
        const rings = offsetPaths([this.array as any], distance, normal, 2, 4);
        if (rings.length > 1)
            throw new RangeError(
                'Offset produced multiple contours; use offsetPaths to retrieve all contours',
            );
        return new Polygon<T>(rings[0] || []);
    }

    containPoint(point: Vec3, tolerance: number = 1e-8): boolean {
        if (this.length < 3) return false;
        const points = this.array as any as Vec3[],
            plane = recognitionPlane(points);
        if (Math.abs(plane.signedDistanceToPoint(point)) > tolerance) return false;
        const n = plane.normal,
            u = n
                .clone()
                .cross(Math.abs(n.x) < 0.9 ? Vec3.UnitX : Vec3.UnitY)
                .normalize(),
            v = n.clone().cross(u);
        const x = point.dot(u),
            y = point.dot(v);
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            if (point.distanceSegment(new Segment(points[j], points[i])).distance <= tolerance)
                return true;
            const xi = points[i].dot(u),
                yi = points[i].dot(v),
                xj = points[j].dot(u),
                yj = points[j].dot(v);
            if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
    }

    containsPoint(point: Vec3, tolerance: number = 1e-8): boolean {
        return this.containPoint(point, tolerance);
    }
    distancePoint(point: Vec3): DistanceResult {
        if (this.length < 3)
            throw new RangeError('Polygon requires at least three non-collinear points');
        const plane = recognitionPlane(this.array as any),
            projection = point.clone().projectOnPlane(plane);
        if (this.containsPoint(projection)) {
            const result = point.distancePlane(plane);
            result.closests.reverse();
            result.parameters.reverse();
            return result;
        }
        const result = point.distancePolyline([...(this.array as any), this.first]);
        result.closests.reverse();
        result.parameters.reverse();
        return result;
    }
}
