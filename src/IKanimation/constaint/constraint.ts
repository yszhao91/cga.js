import { Mat4 } from '../../math/Mat4';
import type { Vec3 } from '../../math/Vec3';
import type { Bone } from '../Bone';

export enum ISpace {
    Globe,
    Local,
}
export abstract class TypedConstraint {
    space = ISpace.Local;
    matrix = new Mat4();
    abstract readonly kind: 'hinge' | 'slider';
    abstract axis: Vec3;
    worldAxis(bone: Bone) {
        if (!Number.isFinite(this.axis.lengthSq()) || this.axis.lengthSq() === 0)
            throw new RangeError('Constraint axis must be finite and nonzero');
        const axis = this.axis.clone().normalize();
        return this.space === ISpace.Local
            ? axis.applyQuat(bone.rotation).transformDirection(this.matrix)
            : axis;
    }
}
