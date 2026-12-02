import { distance as queryGeometryDistance } from '../alg/query';
import {
    distanceResult,
    linearDistance,
    pointTriangle,
    polylineDistance,
    reverseDistance,
    roundedDistance,
} from '../alg/queries';
import type { DistanceResult } from '../alg/result';
import type { TypedArrayLike } from '../render/types';
import type { Box } from '../struct/3d/Box';
import type { Capsule } from '../struct/3d/Capsule';
import type { Circle } from '../struct/3d/Circle';
import type { Disk } from '../struct/3d/Disk';
import type { Line } from '../struct/3d/Line';
import type { Plane } from '../struct/3d/Plane';
import type { Polyline } from '../struct/3d/Polyline';
import type { Ray } from '../struct/3d/Ray';
import type { Rectangle } from '../struct/3d/Rectangle';
import type { Segment } from '../struct/3d/Segment';
import type { Sphere } from '../struct/3d/Sphere';
import type { Triangle } from '../struct/3d/Triangle';
import type { Euler } from './Euler';
import type { Mat3 } from './Mat3';
import type { Mat4 } from './Mat4';
import { clamp } from './Math';
import { type Quat, quat } from './Quat';
// import { wgs84RadiiSquared } from '../gis/gis';
export interface IVec2 {
    x: number;
    y: number;
}
export interface IVec3 extends IVec2 {
    z: number;
}
export interface IVec4 extends IVec3 {
    w: number;
}

export class Vec3 implements IVec3 {
    queryDistance(
        other: import('../struct/3d/GeometryQuery').GeometryQuery<any>,
        options: import('../alg/curved').CurvedQueryOptions = {},
    ): import('../alg/result').DistanceResult {
        return queryGeometryDistance(
            this as unknown as import('../struct/3d/GeometryQuery').GeometryQuery<any>,
            other,
            options,
        );
    }

    constructor(
        private _x: number = 0,
        private _y: number = 0,
        private _z: number = 0,
    ) {}

    get x() {
        return this._x;
    }

    set x(value) {
        if (this._x !== value) {
            this._x = value;
            // this.fire('change', 'x', this._x, value)
        }
    }

    get y() {
        return this._y;
    }

    set y(value) {
        if (this._y !== value) {
            this._y = value;
            // this.fire('change', 'y', this._y, value)
        }
    }

    get z() {
        return this._z;
    }

    set z(value) {
        if (this._z !== value) {
            this._z = value;
            // this.fire('change', 'z', this._z, value)
        }
    }

    static isVec3(v: any) {
        return !isNaN(v.x) && !isNaN(v.y) && !isNaN(v.z) && isNaN(v.w);
    }

    get isVec3() {
        return true;
    }

    static get Up() {
        return new Vec3(0, 1, 0);
    }

    static get Down() {
        return new Vec3(0, 1, 0);
    }

    static get UnitX() {
        return new Vec3(1, 0, 0);
    }
    static get UnitY() {
        return new Vec3(0, 1, 0);
    }
    static get UnitZ() {
        return new Vec3(0, 0, 1);
    }

    set(x: number, y: number, z: number) {
        this._x = x;
        this._y = y;
        this._z = z;
        //// this.fire('change');
        return this;
    }

    setScalar(scalar: number) {
        this._x = scalar;
        this._y = scalar;
        this._z = scalar;

        // this.fire('change');
        return this;
    }

    setComponent(index: number, value: number) {
        switch (index) {
            case 0:
                this._x = value;
                break;
            case 1:
                this._y = value;
                break;
            case 2:
                this._z = value;
                break;
            default:
                throw new Error('index is out of range: ' + index);
        }

        return this;
    }

    getComponent(index: number) {
        switch (index) {
            case 0:
                return this._x;
            case 1:
                return this._y;
            case 2:
                return this._z;
            default:
                throw new Error('index is out of range: ' + index);
        }
    }

    clone(): Vec3 {
        return new Vec3(this._x, this._y, this._z);
    }

    copy(v: Vec3) {
        this._x = v.x;
        this._y = v.y;
        this._z = v.z;

        // this.fire('change');
        return this;
    }

    add(v: Vec3, w?: Vec3) {
        if (w !== undefined) {
            console.warn(
                'Vec3: .add() now only accepts one argument. Use .addVecs( a, b ) instead.',
            );
            return this.addVecs(v, w);
        }

        this._x += v.x;
        this._y += v.y;
        this._z += v.z;

        // this.fire('change');
        return this;
    }

    addScalar(s: number) {
        this._x += s;
        this._y += s;
        this._z += s;

        // this.fire('change');
        return this;
    }

    addVecs(a: Vec3, b: Vec3) {
        this._x = a.x + b.x;
        this._y = a.y + b.y;
        this._z = a.z + b.z;

        // this.fire('change');
        return this;
    }

    addScaledVec(v: Vec3, s: number) {
        this._x += v.x * s;
        this._y += v.y * s;
        this._z += v.z * s;

        // this.fire('change');
        return this;
    }

    sub(v: Vec3, w?: Vec3) {
        if (w !== undefined) {
            console.warn(
                'Vec3: .sub() now only accepts one argument. Use .subVecs( a, b ) instead.',
            );
            return this.subVecs(v, w);
        }

        this._x -= v.x;
        this._y -= v.y;
        this._z -= v.z;

        // this.fire('change');
        return this;
    }

    subScalar(s: number) {
        this._x -= s;
        this._y -= s;
        this._z -= s;

        // this.fire('change');
        return this;
    }

    subVecs(a: Vec3, b: Vec3) {
        this._x = a.x - b.x;
        this._y = a.y - b.y;
        this._z = a.z - b.z;

        // this.fire('change');
        return this;
    }

    multiply(v: Vec3, w?: Vec3) {
        if (w !== undefined) {
            return this.multiplyVecs(v, w);
        }

        this._x *= v.x;
        this._y *= v.y;
        this._z *= v.z;

        // this.fire('change');
        return this;
    }

    multiplyScalar(scalar: number) {
        this._x *= scalar;
        this._y *= scalar;
        this._z *= scalar;

        // this.fire('change');
        return this;
    }

    multiplyVecs(a: Vec3, b: Vec3) {
        this._x = a.x * b.x;
        this._y = a.y * b.y;
        this._z = a.z * b.z;

        // this.fire('change');
        return this;
    }

    applyEuler(euler: Euler) {
        if (!(euler && euler.isEuler)) {
            console.error(
                'Vec3: .applyEuler() now expects an Euler rotation rather than a Vec3 and order.',
            );
        }

        return this.applyQuat(_quat.setFromEuler(euler));
    }

    applyAxisAngle(axis: any, angle: any) {
        return this.applyQuat(_quat.setFromAxisAngle(axis, angle));
    }

    applyNormalMat(m: Mat3) {
        return this.applyMat3(m).normalize();
    }

    applyMat3(m: Mat3) {
        var x = this._x,
            y = this._y,
            z = this._z;
        var e = m.elements;

        this._x = e[0] * x + e[3] * y + e[6] * z;
        this._y = e[1] * x + e[4] * y + e[7] * z;
        this._z = e[2] * x + e[5] * y + e[8] * z;

        // this.fire('change');
        return this;
    }

    applyMat4(m: Mat4) {
        var x = this._x,
            y = this._y,
            z = this._z;
        var e = m.elements;

        var w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);

        this._x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
        this._y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
        this._z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;

        // this.fire('change');
        return this;
    }

    applyQuat(q: Quat) {
        var x = this._x,
            y = this._y,
            z = this._z;
        var qx = q.x,
            qy = q.y,
            qz = q.z,
            qw = q.w;

        // calculate Quat * Vec

        var ix = qw * x + qy * z - qz * y;
        var iy = qw * y + qz * x - qx * z;
        var iz = qw * z + qx * y - qy * x;
        var iw = -qx * x - qy * y - qz * z;

        // calculate result * inverse Quat

        this._x = ix * qw + iw * -qx + iy * -qz - iz * -qy;
        this._y = iy * qw + iw * -qy + iz * -qx - ix * -qz;
        this._z = iz * qw + iw * -qz + ix * -qy - iy * -qx;

        // this.fire('change');
        return this;
    }

    project(camera: { matrixWorldInverse: any; projectionMat: any }) {
        return this.applyMat4(camera.matrixWorldInverse).applyMat4(camera.projectionMat);
    }

    unproject(camera: { projectionMatInverse: any; matrixWorld: any }) {
        return this.applyMat4(camera.projectionMatInverse).applyMat4(camera.matrixWorld);
    }

    transformDirection(m: Mat4) {
        // input: Mat4 affine matrix
        // Vec interpreted as a direction

        var x = this._x,
            y = this._y,
            z = this._z;
        var e = m.elements;

        this._x = e[0] * x + e[4] * y + e[8] * z;
        this._y = e[1] * x + e[5] * y + e[9] * z;
        this._z = e[2] * x + e[6] * y + e[10] * z;

        // this.fire('change');
        return this.normalize();
    }

    divide(v: Vec3) {
        this._x /= v.x;
        this._y /= v.y;
        this._z /= v.z;

        // this.fire('change');
        return this;
    }

    divideScalar(scalar: number) {
        return this.multiplyScalar(1 / scalar);
    }

    min(v: Vec3) {
        this._x = Math.min(this._x, v.x);
        this._y = Math.min(this._y, v.y);
        this._z = Math.min(this._z, v.z);

        // this.fire('change');
        return this;
    }

    max(v: Vec3) {
        this._x = Math.max(this._x, v.x);
        this._y = Math.max(this._y, v.y);
        this._z = Math.max(this._z, v.z);

        // this.fire('change');
        return this;
    }

    clamp(min: Vec3, max: Vec3) {
        // assumes min < max, componentwise

        this._x = Math.max(min.x, Math.min(max.x, this._x));
        this._y = Math.max(min.y, Math.min(max.y, this._y));
        this._z = Math.max(min.z, Math.min(max.z, this._z));

        // this.fire('change');
        return this;
    }

    clampScalar(minVal: number, maxVal: number) {
        this._x = Math.max(minVal, Math.min(maxVal, this._x));
        this._y = Math.max(minVal, Math.min(maxVal, this._y));
        this._z = Math.max(minVal, Math.min(maxVal, this._z));

        // this.fire('change');
        return this;
    }

    clampLength(min: number, max: number) {
        var length = this.length();

        return this.divideScalar(length || 1).multiplyScalar(Math.max(min, Math.min(max, length)));
    }

    floor() {
        this._x = Math.floor(this._x);
        this._y = Math.floor(this._y);
        this._z = Math.floor(this._z);

        // this.fire('change');
        return this;
    }

    ceil() {
        this._x = Math.ceil(this._x);
        this._y = Math.ceil(this._y);
        this._z = Math.ceil(this._z);

        // this.fire('change');
        return this;
    }

    round() {
        this._x = Math.round(this._x);
        this._y = Math.round(this._y);
        this._z = Math.round(this._z);

        // this.fire('change');
        return this;
    }

    roundToZero() {
        this._x = this._x < 0 ? Math.ceil(this._x) : Math.floor(this._x);
        this._y = this._y < 0 ? Math.ceil(this._y) : Math.floor(this._y);
        this._z = this._z < 0 ? Math.ceil(this._z) : Math.floor(this._z);

        // this.fire('change');
        return this;
    }

    negate() {
        this._x = -this._x;
        this._y = -this._y;
        this._z = -this._z;

        // this.fire('change');
        return this;
    }

    dot(v: Vec3) {
        return this._x * v.x + this._y * v.y + this._z * v.z;
    }

    // TODO lengthSquared?

    lengthSq() {
        return this._x * this._x + this._y * this._y + this._z * this._z;
    }

    length() {
        return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z);
    }

    manhattanLength() {
        return Math.abs(this._x) + Math.abs(this._y) + Math.abs(this._z);
    }

    normalize(robust = false) {
        return this.divideScalar(this.length() || 1);

        // if (robust)
        // {
        //   var maxAbsComp = Math.abs(v[0]);
        //   for (var i = 1; i < N; ++i)
        //   {
        //     var absComp = Math.abs(v[i]);
        //     if (absComp > maxAbsComp)
        //     {
        //       maxAbsComp = absComp;
        //     }
        //   }

        //   var length;
        //   if (maxAbsComp > 0)
        //   {
        //     v /= maxAbsComp;
        //     length = Math.sqrt(Dot(v, v));
        //     v /= length;
        //     length *= maxAbsComp;
        //   }
        //   else
        //   {
        //     length = 0;
        //     for (var i = 0; i < N; ++i)
        //     {
        //       v[i] = 0;
        //     }
        //   }
        //   return length;
        // }
        // else
        // {
        //   var length = this.length();
        //   if (length > 0)
        //   {
        //     v /= length;
        //   }
        //   else
        //   {
        //     for (var i = 0; i < N; ++i)
        //     {
        //       v[i] = 0;
        //     }
        //   }
        // }
    }

    setLength(length: any) {
        return this.normalize().multiplyScalar(length);
    }

    lerp(v: Vec3, alpha: number) {
        this._x += (v.x - this._x) * alpha;
        this._y += (v.y - this._y) * alpha;
        this._z += (v.z - this._z) * alpha;

        return this;
    }

    lerpVecs(v1: Vec3, v2: any, alpha: any) {
        return this.subVecs(v2, v1).multiplyScalar(alpha).add(v1);
    }

    slerp(v2: any, radian: number) {
        return this.slerpVecs(this, v2, radian);
    }

    /**
     *  v1 到 v2 选择angle弧度  v1，v2构成一个平面
     * @param v1
     * @param v2
     * @param alpha
     * @returns
     */
    slerpVecs(v1: Vec3, v2: any, radian: number) {
        this.crossVecs(v1, v2).normalize();
        _quat.setFromAxisAngle(this, radian);
        this.applyQuat(_quat);
    }

    cross(v: Vec3, w?: Vec3) {
        if (w !== undefined) {
            console.warn(
                'Vec3: .cross() now only accepts one argument. Use .crossVecs( a, b ) instead.',
            );
            return this.crossVecs(v, w);
        }

        return this.crossVecs(this, v);
    }

    crossVecs(a: Vec3, b: Vec3) {
        var ax = a.x,
            ay = a.y,
            az = a.z;
        var bx = b.x,
            by = b.y,
            bz = b.z;

        this._x = ay * bz - az * by;
        this._y = az * bx - ax * bz;
        this._z = ax * by - ay * bx;

        return this;
    }

    projectOnVec(vec: Vec3) {
        var scalar = vec.dot(this) / vec.lengthSq();

        return this.copy(vec).multiplyScalar(scalar);
    }

    /**
     * 投影到法线的所在平面  相当于平面上距离点最近的点
     * @param planeNormal
     * @returns
     */
    projectOnPlaneNormal(normal: Vec3, w: number = 0) {
        const lengthSq = normal.lengthSq();
        if (!lengthSq) throw new RangeError('Plane normal must be non-zero');
        return this.sub(normal.clone().multiplyScalar((normal.dot(this) + w) / lengthSq));
    }

    /**
     * 投影到平面
     * @param normal 正交化的法线
     * @param w  距离
     * @returns
     */
    projectOnPlaneNormalDis(normal: Vec3, w: number) {
        return this.projectOnPlaneNormal(normal, -w);
    }

    /**
     * 投影到平面
     * @param plane 平面
     * @returns
     */
    projectOnPlane(plane: Plane) {
        return this.copy(this.distancePlane(plane).closests![1]);
    }

    /**
     * 从指定方向线(斜线，也可能是法线)上投影到平面
     * @param planeNormal
     * @param dir
     */
    projectDirectionOnPlane(plane: Plane, dir: Vec3) {
        const denominator = plane.normal.dot(dir);
        if (denominator === 0)
            throw new RangeError('Projection direction is parallel to the plane');
        return this.add(
            dir.clone().multiplyScalar(-(plane.normal.dot(this) + plane.w) / denominator),
        );
    }

    reflect(normal: any) {
        // reflect incident Vec off plane orthogonal to normal
        // normal is assumed to have unit length

        return this.sub(_vec.copy(normal).multiplyScalar(2 * this.dot(normal)));
    }

    /**
     * 两个向量的夹角
     * @param v
     * @param normal
     * @returns
     */
    angleTo(v: Vec3, normal?: Vec3 | any) {
        if (normal) return this.angleToEx(v, normal);

        var theta = this.dot(v) / Math.sqrt(this.lengthSq() * v.lengthSq());
        return Math.acos(clamp(theta, -1, 1));
    }

    /**
     * 一个向量到另一个向量的角度
     * @param v
     * @param normal
     * @returns
     */
    angleToEx(v: Vec3, normal: Vec3) {
        var theta = this.dot(v) / Math.sqrt(this.lengthSq() * v.lengthSq());

        if (this.clone().cross(v).dot(normal) > 0) return Math.acos(clamp(theta, -1, 1));
        else return Math.PI * 2 - Math.acos(clamp(theta, -1, 1));
    }

    distanceTo(v: any) {
        return Math.sqrt(this.distanceToSquared(v));
    }

    distanceToSquared(v: Vec3) {
        var dx = this._x - v.x,
            dy = this._y - v.y,
            dz = this._z - v.z;

        return dx * dx + dy * dy + dz * dz;
    }

    manhattanDistanceTo(v: Vec3) {
        return Math.abs(this._x - v.x) + Math.abs(this._y - v.y) + Math.abs(this._z - v.z);
    }

    setFromSpherical(s: { radius: number; phi: number; theta: number }) {
        return this.setFromSphericalCoords(s.radius, s.phi, s.theta);
    }

    setFromSphericalCoords(radius: number, phi: number, theta: number) {
        var sinPhiRadius = Math.sin(phi) * radius;

        this._x = sinPhiRadius * Math.sin(theta);
        this._y = Math.cos(phi) * radius;
        this._z = sinPhiRadius * Math.cos(theta);

        return this;
    }

    setFromCylindrical(c: { radius: any; theta: any; y: any }) {
        return this.setFromCylindricalCoords(c.radius, c.theta, c.y);
    }

    setFromCylindricalCoords(radius: number, theta: number, y: number) {
        this._x = radius * Math.sin(theta);
        this._y = y;
        this._z = radius * Math.cos(theta);

        return this;
    }

    setFromMatPosition(m: { elements: any }) {
        var e = m.elements;

        this._x = e[12];
        this._y = e[13];
        this._z = e[14];

        return this;
    }

    setFromMatScale(m: any) {
        var sx = this.setFromMatColumn(m, 0).length();
        var sy = this.setFromMatColumn(m, 1).length();
        var sz = this.setFromMatColumn(m, 2).length();

        this._x = sx;
        this._y = sy;
        this._z = sz;

        return this;
    }

    setFromMatColumn(m: { elements: any }, index: number) {
        return this.fromArray(m.elements, index * 4);
    }

    equals(v: Vec3) {
        return v.x === this._x && v.y === this._y && v.z === this._z;
    }

    fromArray(array: ArrayLike<number>, offset?: number) {
        if (offset === undefined) offset = 0;

        this._x = array[offset];
        this._y = array[offset + 1];
        this._z = array[offset + 2];

        return this;
    }

    toArray(): number[];
    toArray<T extends TypedArrayLike>(array: T, offset?: number): T;
    toArray(array: TypedArrayLike = [], offset: number = 0) {
        array[offset] = this._x;
        array[offset + 1] = this._y;
        array[offset + 2] = this._z;

        return array;
    }

    fromBufferAttribute(
        attribute: {
            getX: (arg0: any) => number;
            getY: (arg0: any) => number;
            getZ: (arg0: any) => number;
        },
        index: any,
        offset?: number,
    ) {
        if (offset !== undefined) {
            console.warn('Vec3: offset has been removed from .fromBufferAttribute().');
        }

        this._x = attribute.getX(index);
        this._y = attribute.getY(index);
        this._z = attribute.getZ(index);

        return this;
    }

    toFixed(fractionDigits: number | undefined) {
        if (fractionDigits !== undefined) {
            this._x = parseFloat(this._x.toFixed(fractionDigits));
            this._y = parseFloat(this._y.toFixed(fractionDigits));
            this._z = parseFloat(this._z.toFixed(fractionDigits));
        }
        return this;
    }

    //---Distance-------------------------------------------------------------------------------
    distancePoint(point: Vec3): DistanceResult {
        return distanceResult(this.clone(), point.clone(), [0, 0]);
    }

    distanceVec3(point: Vec3): DistanceResult {
        return this.distancePoint(point);
    }

    /**
     * 点到直线的距离  point distance to Line
     * @param line
     */
    distanceLine(line: Line): DistanceResult {
        return linearDistance(this, v3(), 0, 0, line.origin, line.direction, -Infinity, Infinity);
    }

    /**
     * Test success
     * 到射线的距离
     * @param  {Line} line
     * @returns {Object} lineParameter 最近点的参数  lineClosest 最近点  distanceSqr 到最近点距离的平方  distance 到最近点距离
     */
    distanceRay(ray: Ray): DistanceResult {
        return linearDistance(this, v3(), 0, 0, ray.origin, ray.direction, 0, Infinity);
    }

    /**
     * Test success
     * 到线段的距离
     * @param  {Line} line
     * @returns {Object} lineParameter 最近点的参数  lineClosest 最近点  distanceSqr 到最近点距离的平方  distance 到最近点距离
     */
    distanceSegment(segment: Segment): DistanceResult {
        return linearDistance(
            this,
            v3(),
            0,
            0,
            segment.p0,
            segment.p1.clone().sub(segment.p0),
            0,
            1,
        );
    }

    /**
     * 点与线段的距离
     * @param plane
     */
    distancePlane(plane: Plane): DistanceResult {
        const n2 = plane.normal.lengthSq();
        if (!n2) throw new RangeError('Plane normal must be non-zero');
        const value = this.dot(plane.normal) + plane.w;
        const closest = this.clone().sub(plane.normal.clone().multiplyScalar(value / n2));
        return {
            ...distanceResult(this.clone(), closest, [0, 0]),
            signedDistance: value / Math.sqrt(n2),
        };
    }

    /**
     * 点与圆圈的距离
     * @param {*} circle
     * @param {*} disk
     * @returns {} result
     */
    distanceCircle(circle: Circle): DistanceResult {
        const normal = circle.normal.clone().normalize();
        const offset = this.clone().sub(circle.center);
        const radial = offset.clone().sub(normal.clone().multiplyScalar(normal.dot(offset)));
        const equidistant = radial.lengthSq() <= 1e-24 * Math.max(1, offset.lengthSq());
        if (equidistant)
            radial.crossVecs(normal, Math.abs(normal.x) < 0.9 ? Vec3.UnitX : Vec3.UnitY);
        const closest = circle.closestPoint(this);
        return {
            ...distanceResult(this.clone(), closest, [0, 0]),
            circleClosest: closest,
            equidistant,
        };
    }

    /**
     * 点与圆盘的距离
     * @param {*} Disk
     * @returns {} result
     */
    distanceDisk(disk: Disk): DistanceResult {
        const normal = disk.normal.clone().normalize(),
            offset = this.clone().sub(disk.center);
        const signedDistance = normal.dot(offset),
            radial = offset.sub(normal.multiplyScalar(signedDistance));
        if (radial.length() > disk.radius) radial.normalize().multiplyScalar(disk.radius);
        const closest = disk.center.clone().add(radial);
        return {
            ...distanceResult(this.clone(), closest, [0, 0]),
            diskClosest: closest,
            signedDistance,
        };
    }
    /**
     * 点与线段的距离
     * 点与折线的距离 测试排除法，平均比线性检索(暴力法)要快两倍以上
     * @param { Polyline | Vec3[]} polyline
     */
    distancePolyline(polyline: Polyline<Vec3> | Vec3[]): DistanceResult {
        return polylineDistance(Array.isArray(polyline) ? polyline : polyline.array, (a, b) =>
            (() => {
                const d = b.clone().sub(a),
                    t = clamp(this.clone().sub(a).dot(d) / (d.lengthSq() || 1), 0, 1);
                return distanceResult(this.clone(), a.clone().add(d.multiplyScalar(t)), [0, t]);
            })(),
        );
    }

    /**
     * 点到三角形的距离
     * @param {Triangle} triangle
     */
    distanceTriangle(triangle: Triangle): DistanceResult {
        return pointTriangle(this, triangle);
    }

    /**
     * 点到矩形的距离
     * @param  {Rectangle} rectangle
     */
    distanceRectangle(rectangle: Rectangle): DistanceResult {
        const local = this.clone().sub(rectangle.center),
            axes = rectangle.axis,
            extent = rectangle.extent;
        const coordinates = axes.map((axis, i) =>
            Math.max(-extent[i], Math.min(extent[i], local.dot(axis))),
        );
        const closest = rectangle.center
            .add(axes[0].clone().multiplyScalar(coordinates[0]))
            .add(axes[1].clone().multiplyScalar(coordinates[1]));
        return {
            ...distanceResult(this.clone(), closest, [0, coordinates]),
            rectangleParameters: coordinates,
        };
    }

    /**
     * 点到胶囊的距离
     * @param {Capsule} capsule
     */
    distanceCapsule(capsule: Capsule): DistanceResult {
        return roundedDistance(this.distanceSegment(capsule), 0, capsule.radius);
    }

    //---Intersection-------------------------------------------------------------------------------
    distanceSphere(sphere: Sphere): DistanceResult {
        return roundedDistance(
            distanceResult(this.clone(), sphere.center.clone()),
            0,
            sphere.radius,
        );
    }
    distanceBox(box: Box): DistanceResult {
        return reverseDistance(box.distancePoint(this));
    }
    readonly kind = 'Point' as const;
    toJSON(): import('../struct/3d/GeometryQuery').GeometryData {
        return { kind: this.kind, vertices: [this.toArray()] };
    }
}

const _vec = v3();
const _quat: Quat = quat();

export function v3(x?: number, y?: number, z?: number) {
    return new Vec3(x, y, z);
}
