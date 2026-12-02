import { Vec3 } from '../../math/Vec3';
import type { Mat4 } from '../../math/Mat4';
import { ArrayList } from '../data/ArrayList';
export interface IDistanceResut {
    isNode: boolean;
    point: Vec3;
    direction: Vec3;
}

/** Polyline with mileage and frame caches. Call init after editing coordinates through array. */
export class Path<T extends Vec3 = Vec3> extends ArrayList<T> {
    _closed: boolean;
    _calcNoraml = false;
    constructor(vs: T[] | ArrayList<T> = [], closed = false, calcNormal = false) {
        super(vs);
        this._closed = closed;
        this.init(calcNormal);
    }
    init(calcNormal = this._calcNoraml) {
        this._calcNoraml = calcNormal;
        let mileage = 0;
        for (let i = 0; i < this.length; i++) {
            const point = this.get(i),
                previous = this.get(Math.max(0, i - 1));
            point.len = i ? point.distanceTo(previous) : 0;
            mileage += point.len;
            point.tlen = mileage;
            const next = this.get(i + 1 < this.length ? i + 1 : this.closed ? 0 : i);
            point.direction = next.clone().sub(point).normalize();
            if (!this.closed && i === this.length - 1 && i > 0)
                point.direction.copy(previous.direction);
        }
        if (calcNormal)
            for (let i = 0; i < this.length; i++) {
                const point = this.get(i),
                    d = point.direction as Vec3,
                    previous = this.get(i ? i - 1 : this.closed ? this.length - 1 : 0)
                        .direction as Vec3;
                const n = previous.clone().cross(d);
                if (n.lengthSq() < 1e-20 && d.lengthSq() > 0)
                    n.copy(Math.abs(d.z) < 0.9 ? Vec3.UnitZ : Vec3.UnitY).projectOnPlaneNormal(d);
                point.normal = n.normalize();
                point.bdirection = previous.clone().add(d).normalize();
                if (point.bdirection.lengthSq() === 0) point.bdirection.copy(d);
                point.bnormal = point.bdirection.clone().cross(n).normalize();
            }
        return this;
    }
    set closed(value: boolean) {
        this._closed = value;
        this.init();
    }
    get closed() {
        return this._closed;
    }
    get tlen() {
        return this.length
            ? this.get(-1).tlen +
                  (this.closed && this.length > 1 ? this.last.distanceTo(this.first) : 0)
            : 0;
    }
    applyMat4(matrix: Mat4) {
        this._array.forEach((p) => p.applyMat4(matrix));
        return this.init();
    }
    scale(x: number, y: number, z: number) {
        if (![x, y, z].every(Number.isFinite)) throw new RangeError('Scale must be finite');
        this._array.forEach((p) => p.multiply(new Vec3(x, y, z)));
        return this.init();
    }
    getPointByDistance(distance: number, left = 0, right = this.length - 1): IDistanceResut | null {
        if (!this.length || !Number.isFinite(distance) || distance < 0 || distance > this.tlen)
            return null;
        if (
            !Number.isInteger(left) ||
            !Number.isInteger(right) ||
            left < 0 ||
            right >= this.length ||
            left > right
        )
            throw new RangeError('Invalid path search range');
        if (this.length === 1)
            return { isNode: true, point: this.first.clone(), direction: new Vec3() };
        if (this.closed && distance > this.last.tlen)
            return {
                isNode: distance === this.tlen,
                point: this.last
                    .clone()
                    .lerp(this.first, (distance - this.last.tlen) / (this.tlen - this.last.tlen)),
                direction: this.last.direction.clone(),
            };
        while (left < right) {
            const mid = Math.floor((left + right + 1) / 2);
            if (this.get(mid).tlen <= distance) left = mid;
            else right = mid - 1;
        }
        const p = this.get(left);
        if (p.tlen === distance)
            return { isNode: true, point: p.clone(), direction: p.direction.clone() };
        const next = this.get(left + 1);
        if (!next || !next.len) return null;
        return {
            isNode: false,
            point: p.clone().lerp(next, (distance - p.tlen) / next.len),
            direction: p.direction.clone(),
        };
    }
    getPointByDistancePure(distance: number, left = 0, right = this.length - 1) {
        return this.getPointByDistance(distance, left, right)?.point ?? null;
    }
    splitByFromToDistance(from = 0, to = 0): Path<Vec3> | null {
        if (
            !Number.isFinite(from) ||
            !Number.isFinite(to) ||
            from < 0 ||
            to > this.tlen ||
            to <= from
        )
            return null;
        const start = this.getPointByDistancePure(from),
            end = this.getPointByDistancePure(to);
        if (!start || !end) return null;
        const points = [
            start,
            ...this._array
                .filter((p) => (p as any).tlen > from && (p as any).tlen < to)
                .map((p) => p.clone()),
            end,
        ];
        return new Path(points, false, this._calcNoraml);
    }
    splitAverage(count: number): Path<T> {
        if (!Number.isSafeInteger(count) || count < 1)
            throw new RangeError('Segment count must be a positive integer');
        if (!this.length) return new Path<T>([], this.closed, this._calcNoraml);
        const n = this.closed ? count : count + 1;
        return new Path<T>(
            Array.from(
                { length: n },
                (_, i) => this.getPointByDistancePure((this.tlen * i) / count)! as T,
            ),
            this.closed,
            this._calcNoraml,
        );
    }
    splitAverageLength(length: number, integer = true) {
        if (!Number.isFinite(length) || length <= 0)
            throw new RangeError('Segment length must be positive');
        return this.splitAverage(
            Math.max(1, integer ? Math.round(this.tlen / length) : Math.ceil(this.tlen / length)),
        );
    }
    add(...points: T[]) {
        this._array.push(...points.map((p) => p.clone() as T));
        return this.init();
    }
    override push(...points: T[]) {
        this.add(...points);
    }
    override pop() {
        const value = this._array.pop();
        this.init();
        return value;
    }
    override unshift(...points: T[]) {
        const length = this._array.unshift(...points.map((p) => p.clone() as T));
        this.init();
        return length;
    }
    override insertAt(index: number, ...points: T[]) {
        this._array.splice(index, 0, ...points.map((p) => p.clone() as T));
        this.init();
    }
    override splice(start: number, deleteCount: number, ...points: T[]) {
        this._array.splice(start, deleteCount, ...points.map((p) => p.clone() as T));
        this.init();
    }
    override reverse() {
        this._array.reverse();
        return this.init();
    }
    override clone(): Path<T> {
        return new Path(this._array, this.closed, this._calcNoraml);
    }
    static totalMileages(points: ArrayLike<Vec3>) {
        let sum = 0;
        for (let i = 1; i < points.length; i++) sum += points[i].distanceTo(points[i - 1]);
        return sum;
    }
    static getPerMileages(points: ArrayLike<Vec3>, normalize = false, totalMileage?: number) {
        const result: number[] = [];
        let sum = 0;
        for (let i = 0; i < points.length; i++) {
            if (i) sum += points[i].distanceTo(points[i - 1]);
            result.push(sum);
        }
        const total = totalMileage ?? sum;
        if (normalize && (!Number.isFinite(total) || total < 0))
            throw new RangeError('Invalid total mileage');
        return normalize ? result.map((value) => (total ? value / total : 0)) : result;
    }
}
