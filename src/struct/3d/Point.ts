import { Vec3 } from '../../math/Vec3';
import type { GeometryQuery } from './GeometryQuery';

export class Point extends Vec3 implements GeometryQuery<Point> {
    constructor(_x: number = 0, _y: number = 0, _z: number = 0) {
        super(_x, _y, _z);
    }
    clone(): Point {
        return new Point(this.x, this.y, this.z);
    }
}
