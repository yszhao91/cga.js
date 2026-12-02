import { HVec3 } from '../math/HVec3';
import Decimal, { type DecimalValue } from '../math/Decimal';

export enum Side {
    COPLANAR = 0,
    FRONT = 1,
    BACK = 2,
    SPANNING = 3,
}
export class Polygon {
    w = new Decimal(0);
    normal = new HVec3();
    vertices: HVec3[];
    readonly epsilon: Decimal;
    constructor(vertices: readonly HVec3[] = [], epsilon: DecimalValue = '1e-15') {
        this.epsilon = new Decimal(epsilon);
        if (!this.epsilon.isFinite() || this.epsilon.isNegative())
            throw new RangeError('Invalid CSG tolerance');
        this.vertices = vertices.map((v) => v.clone());
        if (vertices.length) {
            this.calcPlane();
            if (this.vertices.some((v) => this.normal.dot(v).sub(this.w).abs().gt(this.epsilon)))
                throw new RangeError('CSG polygon must be planar');
            for (let i = 0; i < this.vertices.length; i++) {
                const a = this.vertices[i],
                    b = this.vertices[(i + 1) % this.vertices.length],
                    c = this.vertices[(i + 2) % this.vertices.length];
                if (
                    b
                        .clone()
                        .sub(a)
                        .cross(c.clone().sub(b))
                        .dot(this.normal)
                        .lt(this.epsilon.negated())
                )
                    throw new RangeError('CSG polygon must be convex and consistently wound');
            }
        }
    }
    calcPlane() {
        if (this.vertices.length < 3)
            throw new RangeError('A polygon needs at least three vertices');
        const a = this.vertices[0];
        for (let i = 1; i + 1 < this.vertices.length; i++) {
            const n = this.vertices[i]
                .clone()
                .sub(a)
                .cross(this.vertices[i + 1].clone().sub(a));
            if (!n.lengthSq().isZero()) {
                this.normal = n.normalize();
                this.w = this.normal.dot(a);
                return this;
            }
        }
        throw new RangeError('Degenerate polygon');
    }
    flip() {
        this.normal.multiplyScalar(-1);
        this.w = this.w.negated();
        this.vertices.reverse();
        return this;
    }
    classifyVertex(v: HVec3) {
        const d = this.normal.dot(v).sub(this.w);
        return d.lt(this.epsilon.negated())
            ? Side.BACK
            : d.gt(this.epsilon)
              ? Side.FRONT
              : Side.COPLANAR;
    }
    classifySide(p: Polygon) {
        return p.vertices.reduce((side, v) => side | this.classifyVertex(v), Side.COPLANAR) as Side;
    }
    splitPolygon(
        p: Polygon,
        coplanarFront: Polygon[] = [],
        coplanarBack: Polygon[] = [],
        front: Polygon[] = [],
        back: Polygon[] = [],
    ) {
        const side = this.classifySide(p);
        if (side === Side.COPLANAR)
            (this.normal.dot(p.normal).gt(0) ? coplanarFront : coplanarBack).push(p.clone());
        else if (side === Side.FRONT) front.push(p.clone());
        else if (side === Side.BACK) back.push(p.clone());
        else {
            const f: HVec3[] = [],
                b: HVec3[] = [];
            for (let i = 0; i < p.vertices.length; i++) {
                const vi = p.vertices[i],
                    vj = p.vertices[(i + 1) % p.vertices.length];
                const ti = this.classifyVertex(vi),
                    tj = this.classifyVertex(vj);
                if (ti !== Side.BACK) f.push(vi.clone());
                if (ti !== Side.FRONT) b.push(vi.clone());
                if ((ti | tj) === Side.SPANNING) {
                    const t = this.w
                        .sub(this.normal.dot(vi))
                        .div(this.normal.dot(vj.clone().sub(vi)));
                    const v = vi.clone().lerp(vj, t);
                    f.push(v);
                    b.push(v.clone());
                }
            }
            if (f.length >= 3) front.push(new Polygon(f, p.epsilon));
            if (b.length >= 3) back.push(new Polygon(b, p.epsilon));
        }
    }
    clone() {
        return new Polygon(this.vertices, this.epsilon);
    }
}
