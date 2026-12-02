import type { Vec } from './vec';
import type Decimal from '../math/Decimal';

/** n·p + w = 0; normals are normalized on construction. */
export class Plane {
    normal: Vec;
    w: Decimal;
    constructor(point: Vec, normal: Vec) {
        if (!point.check(normal) || normal.extentSq.isZero())
            throw new RangeError('Plane requires matching dimensions and a nonzero normal');
        this.normal = normal.clone().normalize();
        this.w = point.dot(this.normal).negated();
    }
    signedDistanceTo(point: Vec) {
        return this.normal.dot(point).add(this.w);
    }
    projectPoint(point: Vec) {
        return point.clone().sub(this.normal.clone().multiplyScalar(this.signedDistanceTo(point)));
    }
    clone() {
        return new Plane(this.normal.clone().multiplyScalar(this.w.negated()), this.normal);
    }
    flip() {
        this.normal.multiplyScalar(-1);
        this.w = this.w.negated();
        return this;
    }
}
