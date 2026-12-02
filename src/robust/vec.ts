import Decimal, { type DecimalValue } from '../math/Decimal';

export class Vec {
    _data: Decimal[];
    constructor(...values: DecimalValue[]) {
        this._data = values.map((v) => new Decimal(v));
        if (this._data.some((v) => !v.isFinite()))
            throw new RangeError('Components must be finite');
    }
    get dim() {
        return this._data.length;
    }
    check(v: Vec) {
        return this.dim === v.dim;
    }
    private requireDimension(v: Vec) {
        if (!this.check(v)) throw new RangeError('Vector dimensions must match');
    }
    copy(v: Vec) {
        this._data = v._data.map((x) => new Decimal(x));
        return this;
    }
    clone() {
        return new Vec(...this._data);
    }
    add(v: Vec) {
        this.requireDimension(v);
        this._data = this._data.map((x, i) => x.add(v._data[i]));
        return this;
    }
    sub(v: Vec) {
        this.requireDimension(v);
        this._data = this._data.map((x, i) => x.sub(v._data[i]));
        return this;
    }
    multiplyScalar(s: DecimalValue) {
        this._data = this._data.map((x) => x.mul(s));
        return this;
    }
    cross(v: Vec) {
        if (this.dim !== 3 || v.dim !== 3)
            throw new RangeError('Cross product requires 3D vectors');
        const [x, y, z] = this._data,
            [a, b, c] = v._data;
        this._data = [y.mul(c).sub(z.mul(b)), z.mul(a).sub(x.mul(c)), x.mul(b).sub(y.mul(a))];
        return this;
    }
    get extentSq() {
        return this.dot(this);
    }
    get extent() {
        return this.extentSq.sqrt();
    }
    normalize() {
        const length = this.extent;
        if (!length.isZero()) this._data = this._data.map((x) => x.div(length));
        return this;
    }
    dot(v: Vec) {
        this.requireDimension(v);
        return this._data.reduce((sum, x, i) => sum.add(x.mul(v._data[i])), new Decimal(0));
    }
    toJSON() {
        return this._data.map((v) => v.toString());
    }
}
