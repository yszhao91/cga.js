import { Vec3 } from '../../math/Vec3';
import { TypedConstraint } from './constraint';

export class HingeConstraint extends TypedConstraint {
    readonly kind = 'hinge';
    angle = 0;
    constructor(
        public axis = new Vec3(1, 0, 0),
        public minAngle = -Infinity,
        public maxAngle = Infinity,
    ) {
        super();
    }
    clampDelta(delta: number) {
        if (
            Number.isNaN(this.minAngle) ||
            Number.isNaN(this.maxAngle) ||
            this.minAngle > this.maxAngle
        )
            throw new RangeError('Invalid hinge limits');
        const angle = Math.max(this.minAngle, Math.min(this.maxAngle, this.angle + delta));
        const result = angle - this.angle;
        this.angle = angle;
        return result;
    }
}
export { HingeConstraint as HingeContraint };
