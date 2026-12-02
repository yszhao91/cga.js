import { distance as queryGeometryDistance } from '../../alg/query';
import { circleDistance, type CurvedQueryOptions } from '../../alg/curved';
import { angle } from '../../alg/common';
import { reverseDistance } from '../../alg/queries';
import type { DistanceResult } from '../../alg/result';
import { quat } from '../../math/Quat';
import { Vec3 } from '../../math/Vec3';
import type { GeometryQuery } from './GeometryQuery';

export class Circle implements GeometryQuery<Circle> {
    queryCurved(other: GeometryQuery<any>, options: CurvedQueryOptions = {}) {
        return circleDistance(this, other, options);
    }
    queryDistance(
        other: import('../../struct/3d/GeometryQuery').GeometryQuery<any>,
        options: import('../../alg/curved').CurvedQueryOptions = {},
    ): import('../../alg/result').DistanceResult {
        return queryGeometryDistance(
            this as unknown as import('../../struct/3d/GeometryQuery').GeometryQuery<any>,
            other,
            options,
        );
    }

    basis(): [Vec3, Vec3] {
        const u = Vec3.UnitX.sub(this.normal.clone().multiplyScalar(this.normal.x));
        if (u.lengthSq() < 1e-20)
            u.copy(Vec3.UnitY).sub(this.normal.clone().multiplyScalar(this.normal.y));
        u.normalize();
        return [u, this.normal.clone().cross(u)];
    }
    pointAt(angle: number): Vec3 {
        const [u, v] = this.basis();
        return this.center
            .clone()
            .add(u.multiplyScalar(this.radius * Math.cos(angle)))
            .add(v.multiplyScalar(this.radius * Math.sin(angle)));
    }
    containsAngle(angle: number): boolean {
        if (![this.startAngle, this.lengthAngle, angle].every(Number.isFinite))
            throw new RangeError('Arc angles must be finite');
        if (Math.abs(this.lengthAngle) >= Math.PI * 2 - 1e-14) return true;
        const direction = Math.sign(this.lengthAngle) || 1,
            delta =
                ((((angle - this.startAngle) * direction) % (Math.PI * 2)) + Math.PI * 2) %
                (Math.PI * 2);
        return delta <= Math.abs(this.lengthAngle) + 1e-14 || Math.PI * 2 - delta < 1e-14;
    }
    closestPoint(point: Vec3): Vec3 {
        const offset = point.clone().sub(this.center),
            [u, v] = this.basis(),
            angle = Math.atan2(offset.dot(v), offset.dot(u));
        if (this.containsAngle(angle)) return this.pointAt(angle);
        const a = this.pointAt(this.startAngle),
            b = this.pointAt(this.startAngle + this.lengthAngle);
        return point.distanceToSquared(a) <= point.distanceToSquared(b) ? a : b;
    }
    startAngle: number = 0;
    lengthAngle: number = Math.PI * 2;
    radiusSqr: number = 0;
    /**
     * 圆圈
     * @param  {Vec3} center 中心点
     * @param  {Vec3} normal 法线
     * @param  {Number} radius 半径
     */
    constructor(
        public center: Vec3 = new Vec3(),
        public radius: number = 0,
        startAngle = 0,
        lengthAngle = Math.PI * 2,
        public normal: Vec3 = Vec3.UnitY,
    ) {
        this.startAngle = startAngle;
        this.lengthAngle = lengthAngle;
        this.center = center.clone();
        this.normal = normal.clone().normalize();
        this.set(center, radius, normal);
    }

    area() {
        return Math.PI * this.radius * this.radius;
    }

    /**
     * 两个点
     * @param fixp0
     * @param fixp1
     * @param movep
     * @param normal
     */
    arc1(fixp0: Vec3, fixp1: Vec3, movep: Vec3, normal?: Vec3) {
        this.setFrom3Points(fixp0, fixp1, movep);
        if (normal) this.normal.copy(normal).normalize();
        const [u, v] = this.basis(),
            theta = (point: Vec3) => {
                const p = point.clone().sub(this.center);
                return Math.atan2(p.dot(v), p.dot(u));
            },
            positive = (value: number) => ((value % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        this.startAngle = theta(fixp0);
        const end = positive(theta(fixp1) - this.startAngle),
            middle = positive(theta(movep) - this.startAngle);
        this.lengthAngle = middle <= end ? end : end - Math.PI * 2;
        return this;
    }
    /**
     * 全两个点确定半径，后面点确定 弧度 ,只需要检测鼠标移动时鼠标是否跨过第一条半径即可确定顺逆时针
     * @param fixp0
     * @param fixp1
     * @param movep
     */
    arc2(center: Vec3, fixp1: Vec3, movep: Vec3, ccw: boolean = false, normal: Vec3 = this.normal) {
        this.set(center, center.distanceTo(fixp1), normal);
        const a = fixp1.clone().sub(center),
            b = movep.clone().sub(center);
        let angle = Math.atan2(this.normal.dot(a.clone().cross(b)), a.dot(b));
        if (ccw && angle < 0) angle += 2 * Math.PI;
        if (!ccw && angle > 0) angle -= 2 * Math.PI;
        const [u, v] = this.basis();
        this.startAngle = Math.atan2(a.dot(v), a.dot(u));
        this.lengthAngle = angle;
        return this;
    }

    setFrom3Points(p0: Vec3, p1: Vec3, p2: Vec3, normal?: Vec3) {
        const a = p1.clone().sub(p0),
            b = p2.clone().sub(p0),
            cross = a.clone().cross(b),
            n2 = cross.lengthSq();
        if (!n2) throw new RangeError('Three non-collinear points are required');
        const center = b
            .clone()
            .cross(cross)
            .multiplyScalar(a.lengthSq())
            .add(cross.clone().cross(a).multiplyScalar(b.lengthSq()))
            .multiplyScalar(0.5 / n2)
            .add(p0);
        return this.set(center, center.distanceTo(p0), normal || cross);
    }

    /**
     * 将圆环或者圆弧转化为路径点，生成XY平面上得三维点
     * @param center 中心点
     * @param radius 半径
     * @param startAngle 起始角 右手坐标系 以X正坐标轴为起点 单位弧度
     * @param lengthAngle 弧度长度   单位弧度
     * @param segment 分段
     */
    static toVecs(
        center: Vec3,
        radius: number,
        startAngle: number = 0,
        lengthAngle: number = Math.PI * 2,
        up: Vec3 = Vec3.UnitY,
        segment: number = 16,
    ) {
        if (!Number.isSafeInteger(segment) || segment < 1)
            throw new RangeError('Circle segments must be a positive integer');
        const circle = new Circle(center, radius, startAngle, lengthAngle, up);
        return Array.from({ length: segment + 1 }, (_, i) =>
            circle.pointAt(startAngle + (lengthAngle * i) / segment),
        );
    }

    /**
     * 在p点延伸a，b两个方向，生成半径为r的圆弧，圆弧所在位置在a,b向量的内夹角
     * @param p 位置
     * @param a a方向
     * @param b b方向
     * @param r 圆弧半径
     */
    static PAdBdtoVecs(p: Vec3, a: Vec3, b: Vec3, r: number, segment: number = 3) {
        const angle = a.angleTo(b);
        const d = r / Math.tan(angle / 2);

        const cr = r / Math.sin(angle / 2);
        const c = a.clone().add(b).normalize().multiplyScalar(cr).add(p);

        const cd1 = a.clone().multiplyScalar(d).add(p).sub(c).normalize();
        const cd2 = b.clone().multiplyScalar(d).add(p).sub(c).normalize();

        const up = cd1.clone().cross(cd2).normalize();

        const q = quat().setFromUnitVecs(up, Vec3.UnitY); //两个向量形成一个旋转4元数

        cd1.applyQuat(q);
        cd2.applyQuat(q);

        const startAngle = Vec3.UnitX.angleToEx(cd1, Vec3.UnitY);
        const lengthAngle = Vec3.UnitX.angleToEx(cd2, Vec3.UnitY) - startAngle;

        return this.toVecs(c, r, startAngle, lengthAngle, up, segment);
    }

    static PApBptoVecs(p: Vec3, a: Vec3, b: Vec3, r: number, segment: number = 3) {
        const pa = a.clone().sub(p).normalize();
        const pb = b.clone().sub(p).normalize();

        return Circle.PAdBdtoVecs(p, pa, pb, r, segment);
    }

    set(center: Vec3, radius: number, normal: Vec3 = this.normal): this {
        if (
            radius < 0 ||
            !Number.isFinite(radius) ||
            !Number.isFinite(normal.lengthSq()) ||
            !normal.lengthSq() ||
            ![center.x, center.y, center.z, this.startAngle, this.lengthAngle].every(
                Number.isFinite,
            )
        )
            throw new RangeError('Circle requires non-negative radius and non-zero normal');
        this.center.copy(center);
        this.radius = radius;
        this.radiusSqr = radius * radius;
        this.normal.copy(normal).normalize();
        return this;
    }
    copy(source: Circle): this {
        this.set(source.center, source.radius, source.normal);
        this.startAngle = source.startAngle;
        this.lengthAngle = source.lengthAngle;
        return this;
    }
    clone(): Circle {
        return new Circle().copy(this);
    }
    distancePoint(point: Vec3): DistanceResult {
        return reverseDistance(point.distanceCircle(this));
    }
    readonly kind: import('./GeometryQuery').GeometryKind = 'Circle';
    toJSON(): import('./GeometryQuery').GeometryData {
        return {
            kind: this.kind,
            vertices: [this.center.toArray()],
            normal: this.normal.toArray(),
            radius: this.radius,
            startAngle: this.startAngle,
            lengthAngle: this.lengthAngle,
        };
    }
}

export function circle(center?: Vec3, radius?: number) {
    return new Circle(center, radius);
}
