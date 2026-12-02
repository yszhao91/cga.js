import { Mat4 } from '../math/Mat4';
import { delta4 } from '../math/Math';
import { Quat } from '../math/Quat';
import { Vec3 } from '../math/Vec3';
import { Circle } from '../struct/3d/Circle';
import { Plane } from '../struct/3d/Plane';
import { Point } from '../struct/3d/Point';
import { isDefined } from '../utils/types';

const XYZSort = (e1: Vec3, e2: Vec3) => {
    if (e1.x !== e2.x) return e1.x - e2.x;
    else if (e1.y !== e2.y) return e1.y - e2.y;
    else return e1.z - e2.z;
};

/**
 * 数组深度复制
 * @param {Array} array
 */
export function clone(array: any | any[]) {
    if (!isDefined(array)) return array;

    if (Array.isArray(array)) {
        var result = new Array();
        for (let i = 0; i < array.length; i++) {
            result[i] = clone(array[i]);
        }
        return result;
    } else {
        if (array.clone) return array.clone();
        else return array;
    }
}

/**
 * 点排序函数 xyz 有序排序回调
 * @param {Vector*} a
 * @param {Vector*} b
 */
export function vectorCompare(a: any | Vec3, b: any | Vec3) {
    if (a.x === b.x) {
        if (a.z !== undefined && a.y === b.y) return a.z - b.z;
        else return a.y - b.y;
    } else return a.x - b.x;
}

/**
 * 计算包围盒
 * @param {*} points  点集
 * @returns {Array[min,max]} 返回最小最大值
 */
export function boundingBox(points: Vec3[]) {
    const min = new Vec3(+Infinity, +Infinity, +Infinity);
    const max = new Vec3(-Infinity, -Infinity, -Infinity);
    for (let i = 0; i < points.length; i++) {
        min.min(points[i]);
        max.max(points[i]);
    }
    return [min, max];
}

/**
 *
 * @param {*} points
 * @param {*} quat
 * @param {Boolean} ref 是否是引用
 */
export function applyQuat(points: any | Vec3[], quat: Quat, ref = true): Vec3 | any {
    if (ref) {
        points.flat(Infinity).forEach((point: Vec3 | any) => {
            point.applyQuat(quat);
        });
        return points;
    }

    return applyQuat(clone(points), quat);
}

/**
 * 平移
 * @param {*} points
 * @param {*} distance
 * @param {*} ref
 */
export function translate(points: any | Vec3[], distance: Vec3, ref = true): Vec3[] | any {
    if (ref) {
        points.flat(Infinity).forEach((point: Vec3 | any) => {
            point.add(distance);
        });
        return points;
    }
    return translate(clone(points), distance);
}

/**
 * 旋转
 * @param {*} points
 * @param {*} axis
 * @param {*} angle
 * @param {*} ref
 */
export function rotate(points: any | Vec3[], axis: Vec3, angle: number, ref = true) {
    return applyQuat(points, new Quat().setFromAxisAngle(axis, angle), ref);
}

/**
 * 两个向量之间存在的旋转量来旋转点集
 * @param {*} points
 * @param {*} axis
 * @param {*} angle
 * @param {*} ref
 */
export function rotateByUnitVectors(points: any | Vec3[], vFrom: Vec3, vTo: Vec3, ref = true) {
    return applyQuat(points, new Quat().setFromUnitVecs(vFrom, vTo), ref);
}

/**
 * 缩放
 * @param {*} points
 * @param {*} axis
 * @param {*} angle
 * @param {*} ref
 */
export function scale(points: any | Vec3[], _scale: Vec3, ref = true): Vec3[] | any {
    if (ref) {
        points.flat(Infinity).forEach((point: Vec3 | any) => {
            point.multiply(_scale);
        });
        return points;
    }
    return scale(clone(points), _scale);
}

/**
 * 响应矩阵
 * @param {*} points
 * @param {*} axis
 * @param {*} angle
 * @param {*} ref
 */
export function applyMatrix4(points: any | Vec3[], matrix: Mat4, ref = true): Vec3[] | any {
    if (ref) {
        points.flat(Infinity).forEach((point: Vec3 | any) => {
            point.applyMat4(matrix);
        });
        return points;
    }
    return applyMatrix4(clone(points), matrix);
}

/**
 * 简化点集数组，折线，路径
 * @param {*} points 点集数组，折线，路径 ,继承Array
 * @param {*} maxDistance  简化最大距离
 * @param {*} maxAngle  简化最大角度
 */
export function simplifyPointList(
    points: any | Vec3[],
    maxDistance = 0.1,
    maxAngle = (Math.PI / 180) * 5,
) {
    for (let i = 0; i < points.length - 1; i++) {
        // 删除小距离
        const P = points[i];
        const nextP = points[i + 1];
        if (P.distanceTo(nextP) < maxDistance) {
            if (i === 0) points.splice(i + 1, 1);
            else if (i === points.length - 2) points.splice(i, 1);
            else {
                points.splice(i, 2, P.clone().add(nextP).multiplyScalar(0.5));
            }
            i--;
        }
    }

    for (let i = 1; i < points.length - 1; i++) {
        // 删除小小角度
        const preP = points[i - 1];
        const P = points[i];
        const nextP = points[i + 1];
        if (
            Math.acos(P.clone().sub(preP).normalize().dot(nextP.clone().sub(P).normalize())) <
            maxAngle
        ) {
            points.splice(i, 1);
            i--;
        }
    }
    return points;
}

/**
 * 以某个平面生成对称镜像
 * @param {*} points  点集
 * @param {*} plane 对称镜像平面
 */
export function reverseOnPlane(points: Vec3[], plane: Plane, ref: boolean = true): Vec3[] {
    const output: Vec3[] = ref ? points : clone(points);
    for (const point of output) {
        const projection = point.clone().projectOnPlane(plane);
        point.copy(projection.multiplyScalar(2).sub(point));
    }
    return output;
}

/**
 * 投影到平面
 * @param {*} points 点集
 * @param {*} plane  投影平面
 * @param {*} projectDirect  默认是法线的方向
 */
export function projectOnPlane(
    points: Vec3[],
    plane: Plane,
    direction: Vec3 = plane.normal,
    ref: boolean = true,
): Vec3[] {
    const output: Vec3[] = ref ? points : clone(points);
    if (!plane.normal.dot(direction))
        throw new RangeError('Projection direction is parallel to plane');
    output.forEach((point) => point.projectDirectionOnPlane(plane, direction));
    return output;
}

/**
 * 计算共面点集所在的平面
 * @param {Array<Vec3|Point>} points
 */
export function recognitionPlane(points: Vec3[]): Plane {
    if (points.length < 3) throw new RangeError('At least three non-collinear points are required');
    const a = points[0];
    let b = a;
    for (const p of points) if (a.distanceToSquared(p) > a.distanceToSquared(b)) b = p;
    let c = a,
        area = 0;
    for (const p of points) {
        const value = b.clone().sub(a).cross(p.clone().sub(a)).lengthSq();
        if (value > area) {
            area = value;
            c = p;
        }
    }
    if (area === 0) throw new RangeError('Collinear points do not define a unique plane');
    return new Plane().setFromThreePoint(a, b, c);
}

/**
 * 判断所有点是否在同一个平面
 * @param {Array<Vec3|Point>} points
 * @param {*} precision
 * @returns {Boolean|Plane} 如果在同一个平面返回所在平面，否则返回false
 */
export function isInOnePlane(points: Vec3[], precision: number = delta4): Plane | false {
    const plane = recognitionPlane(points);
    return points.every((point) => Math.abs(plane.signedDistanceToPoint(point)) <= precision)
        ? plane
        : false;
}

/**
 * 判断多边是否共线:
 * 考虑情况点之间的距离应该大于最小容忍值
 * @param  {...Vec3[]} ps  
 */
export function pointsCollinear(...points: Vec3[]): boolean {
    if (points.length < 3) return true;
    const a = points[0],
        b = points.find((p) => p.distanceToSquared(a) > 0);
    if (!b) return true;
    const direction = b.clone().sub(a);
    return points.every(
        (p) =>
            direction.clone().cross(p.clone().sub(a)).lengthSq() <=
            delta4 * delta4 * direction.lengthSq(),
    );
}

/**
 * 三点计算圆
 * @param p0
 * @param p1
 * @param p2
 */
export function calcCircleFromThreePoint(p0: Vec3, p1: Vec3, p2: Vec3) {
    return new Circle().setFrom3Points(p0, p1, p2);
}

export function angle(v0: Vec3, v1: Vec3, normal?: Vec3): number {
    return v0.angleTo(v1, normal);
}
