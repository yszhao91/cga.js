import { Mat4 } from '../math/Mat4';
import { Vec3 } from '../math/Vec3';
import { Quat } from '../math/Quat';
import { Joint } from './Joint';
import type { TypedConstraint } from './constaint/constraint';

export class Bone {
    constraints: TypedConstraint[] = [];
    matrix = new Mat4();
    rotation = new Quat();
    start: Joint;
    end: Joint;
    readonly restDirection: Vec3;
    constructor(start: Joint | Vec3 = new Vec3(), end: Joint | Vec3 = new Vec3(0, 1, 0)) {
        this.start = start instanceof Joint ? start : new Joint(start);
        this.end = end instanceof Joint ? end : new Joint(end);
        this.restDirection = this.end.position.clone().sub(this.start.position).normalize();
        this.updateMatrix();
    }
    /** @deprecated Typo retained for source compatibility. */
    get contraints() {
        return this.constraints;
    }
    set contraints(value: TypedConstraint[]) {
        this.constraints = value;
    }
    get length() {
        return this.start.position.distanceTo(this.end.position);
    }
    updateMatrix() {
        this.matrix.compose(this.start.position, this.rotation, new Vec3(1, 1, 1));
        return this;
    }
}
