import { Vec3 } from '../math/Vec3';
import { Box } from '../struct/3d/Box';
import { Capsule } from '../struct/3d/Capsule';
import { Circle } from '../struct/3d/Circle';
import { Disk } from '../struct/3d/Disk';
import type { GeometryData, GeometryQuery } from '../struct/3d/GeometryQuery';
import { Line } from '../struct/3d/Line';
import { Plane } from '../struct/3d/Plane';
import { Point } from '../struct/3d/Point';
import { Polygon } from '../struct/3d/Polygon';
import { Polyline } from '../struct/3d/Polyline';
import { Ray } from '../struct/3d/Ray';
import { Rectangle } from '../struct/3d/Rectangle';
import { Segment } from '../struct/3d/Segment';
import { Sphere } from '../struct/3d/Sphere';
import { Triangle } from '../struct/3d/Triangle';
import { Shape } from '../struct/3d/Shape';

/** Restore owned geometry from plain data. Never trusts a serialized prototype. */
export function geometryFromJSON(data: GeometryData): GeometryQuery<any> {
    if (!data || !Array.isArray(data.vertices))
        throw new RangeError('Geometry vertices are required');
    const vector = (value: number[] | undefined): Vec3 => {
        if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite))
            throw new RangeError('Coordinates must be three finite numbers');
        return new Vec3(value[0], value[1], value[2]);
    };
    const points = data.vertices.map(vector);
    const count = (expected: number) => {
        if (points.length !== expected) throw new RangeError(`Expected ${expected} vertices`);
    };
    const number = (value: number | undefined): number => {
        if (typeof value !== 'number' || !Number.isFinite(value))
            throw new RangeError('Expected a finite number');
        return value;
    };
    switch (data.kind) {
        case 'Point':
            count(1);
            return new Point().copy(points[0]);
        case 'Line':
            count(2);
            return new Line(points[0], points[1]);
        case 'Ray':
            count(2);
            return new Ray(points[0], points[1]);
        case 'Segment':
            count(2);
            return new Segment(points[0], points[1]);
        case 'Triangle':
            count(3);
            return new Triangle(points[0], points[1], points[2]);
        case 'Rectangle':
            count(4);
            return new Rectangle(points[0], points[1], points[2], points[3]);
        case 'Plane':
            count(0);
            return new Plane(vector(data.normal), number(data.w));
        case 'Circle':
            count(1);
            return new Circle(
                points[0],
                number(data.radius),
                number(data.startAngle),
                number(data.lengthAngle),
                vector(data.normal),
            );
        case 'Disk':
            count(1);
            return new Disk(points[0], number(data.radius), vector(data.normal));
        case 'Sphere':
            count(1);
            return new Sphere(points[0], number(data.radius));
        case 'Capsule':
            count(2);
            return new Capsule(points[0], points[1], number(data.radius));
        case 'Box':
            if (data.empty) {
                count(0);
                return new Box();
            }
            count(2);
            return new Box(points[0], points[1]);
        case 'Polyline':
            return new Polyline(points, vector(data.normal));
        case 'Polygon':
            return new Polygon(points, vector(data.normal));
        case 'Shape':
            if (!Array.isArray(data.holes)) throw new RangeError('Shape holes are required');
            return new Shape(
                points,
                data.holes.map((ring) => {
                    if (!Array.isArray(ring)) throw new RangeError('Invalid hole contour');
                    return ring.map(vector);
                }),
                vector(data.normal),
            );
        default:
            throw new RangeError('Unknown geometry kind');
    }
}
