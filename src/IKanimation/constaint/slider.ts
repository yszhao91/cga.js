import { Vec3 } from '../../math/Vec3';
import { TypedConstraint } from './constraint';

export class SliderConstraint extends TypedConstraint {
    readonly kind = 'slider';
    position = 0;
    constructor(
        public axis = new Vec3(1, 0, 0),
        public min = 0,
        public max = 10,
    ) {
        super();
    }
    clampDelta(delta: number) {
        if (![this.min, this.max].every(Number.isFinite) || this.min > this.max)
            throw new RangeError('Invalid slider limits');
        const position = Math.max(this.min, Math.min(this.max, this.position + delta));
        const result = position - this.position;
        this.position = position;
        return result;
    }
}
