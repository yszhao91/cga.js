import Decimal, { type DecimalValue } from './Decimal';

export interface IHVec2 {
    x: Decimal;
    y: Decimal;
}
export interface IHVec3 extends IHVec2 {
    z: Decimal;
}
export interface IHVec4 extends IHVec3 {
    w: Decimal;
}

/** Mutable decimal vector. Pass strings to preserve more precision than a JS number. */
export class HVec3 implements IHVec3 {
    x: Decimal;
    y: Decimal;
    z: Decimal;
    constructor(x: DecimalValue = 0, y: DecimalValue = 0, z: DecimalValue = 0) {
        this.x = new Decimal(x);
        this.y = new Decimal(y);
        this.z = new Decimal(z);
        if (![this.x, this.y, this.z].every((v) => v.isFinite()))
            throw new RangeError('Vector components must be finite');
    }
    static isVec3(v: unknown): v is IHVec3 {
        return (
            typeof v === 'object' &&
            v !== null &&
            ['x', 'y', 'z'].every((key) => Decimal.isDecimal((v as Record<string, unknown>)[key]))
        );
    }
    get isVec3() {
        return true;
    }
    static get Up() {
        return new HVec3(0, 1, 0);
    }
    static get Down() {
        return new HVec3(0, -1, 0);
    }
    static get UnitX() {
        return new HVec3(1, 0, 0);
    }
    static get UnitY() {
        return new HVec3(0, 1, 0);
    }
    static get UnitZ() {
        return new HVec3(0, 0, 1);
    }
    set(x: DecimalValue, y: DecimalValue, z: DecimalValue) {
        const v = new HVec3(x, y, z);
        this.x = v.x;
        this.y = v.y;
        this.z = v.z;
        return this;
    }
    setScalar(s: DecimalValue) {
        return this.set(s, s, s);
    }
    setComponent(index: number, value: DecimalValue) {
        if (!Number.isInteger(index) || index < 0 || index > 2)
            throw new RangeError('Component index must be 0, 1 or 2');
        const component = new Decimal(value);
        if (!component.isFinite()) throw new RangeError('Component must be finite');
        this[(['x', 'y', 'z'] as const)[index]] = component;
        return this;
    }
    getComponent(index: number) {
        if (!Number.isInteger(index) || index < 0 || index > 2)
            throw new RangeError('Component index must be 0, 1 or 2');
        return this[(['x', 'y', 'z'] as const)[index]];
    }
    copy(v: IHVec3) {
        return this.set(v.x, v.y, v.z);
    }
    clone() {
        return new HVec3(this.x, this.y, this.z);
    }
    add(v: IHVec3, w?: IHVec3) {
        return w ? this.addVecs(v, w) : this.addVecs(this, v);
    }
    addVecs(a: IHVec3, b: IHVec3) {
        return this.set(a.x.add(b.x), a.y.add(b.y), a.z.add(b.z));
    }
    sub(v: IHVec3, w?: IHVec3) {
        return w ? this.subVecs(v, w) : this.subVecs(this, v);
    }
    subVecs(a: IHVec3, b: IHVec3) {
        return this.set(a.x.sub(b.x), a.y.sub(b.y), a.z.sub(b.z));
    }
    multiplyScalar(s: DecimalValue) {
        return this.set(this.x.mul(s), this.y.mul(s), this.z.mul(s));
    }
    divideScalar(s: DecimalValue) {
        if (new Decimal(s).isZero()) throw new RangeError('Division by zero');
        return this.set(this.x.div(s), this.y.div(s), this.z.div(s));
    }
    cross(v: IHVec3, w?: IHVec3) {
        return w ? this.crossVecs(v, w) : this.crossVecs(this, v);
    }
    crossVecs(a: IHVec3, b: IHVec3) {
        return this.set(
            a.y.mul(b.z).sub(a.z.mul(b.y)),
            a.z.mul(b.x).sub(a.x.mul(b.z)),
            a.x.mul(b.y).sub(a.y.mul(b.x)),
        );
    }
    dot(v: IHVec3) {
        return this.x.mul(v.x).add(this.y.mul(v.y)).add(this.z.mul(v.z));
    }
    lengthSq() {
        return this.dot(this);
    }
    length() {
        return this.lengthSq().sqrt();
    }
    normalize() {
        const length = this.length();
        return length.isZero() ? this : this.divideScalar(length);
    }
    lerp(v: IHVec3, alpha: DecimalValue) {
        return this.set(
            this.x.add(v.x.sub(this.x).mul(alpha)),
            this.y.add(v.y.sub(this.y).mul(alpha)),
            this.z.add(v.z.sub(this.z).mul(alpha)),
        );
    }
    distanceTo(v: IHVec3) {
        return this.clone().sub(v).length();
    }
    equals(v: IHVec3) {
        return this.x.eq(v.x) && this.y.eq(v.y) && this.z.eq(v.z);
    }
    toArray() {
        return [this.x, this.y, this.z];
    }
    toJSON() {
        return this.toArray().map((v) => v.toString());
    }
}
