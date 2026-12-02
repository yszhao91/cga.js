import type { Mat4 } from '../math/Mat4';
import { delta4 } from '../math/Math';
import { Quat } from '../math/Quat';
import { v3, Vec3 } from '../math/Vec3';
import { Plane } from '../struct/3d/Plane';
import { clone } from './common';

const _Vec = v3();

/**
 * 点排序函数
 * @param {Vec*} a
 * @param {Vec*} b
 */
export function VecCompare(
    a: { x: number; z: number | undefined; y: number },
    b: { x: number; y: number; z: number },
) {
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
export function boundingBox(points: string | any[]) {
    const min = new Vec3(+Infinity, +Infinity, +Infinity);
    const max = new Vec3(-Infinity, -Infinity, -Infinity);
    for (let i = 0; i < points.length; i++) {
        min.min(points[i]);
        max.max(points[i]);
    }
    return [min, max];
}

/**
 * 点集响应矩阵
 * @param {*} points
 * @param {*} Quat
 * @param {Boolean} ref 是否是引用
 */
export function applyQuat(points: any | any[], quat: Quat, ref: boolean = true): Quat {
    if (ref) {
        points.flat(Infinity).forEach((point: { applyQuat: (arg0: any) => void }) => {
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
export function translate(points: any[] | any, distance?: Vec3, ref = true): any {
    if (ref) {
        points.flat(Infinity).forEach((point: { add: (arg0: any) => void }) => {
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
export function rotate(points: any, axis: any, angle: any, ref = true) {
    return applyQuat(points, new Quat().setFromAxisAngle(axis, angle), ref);
}

/**
 * 两个向量之间存在的旋转量来旋转点集
 * @param {*} points
 * @param {*} axis
 * @param {*} angle
 * @param {*} ref
 */
export function rotateByUnitVecs(points: any, vFrom: any, vTo: any, ref = true) {
    return applyQuat(points, new Quat().setFromUnitVecs(vFrom, vTo), ref);
}

/**
 * 响应矩阵
 * @param {*} points
 * @param {*} axis
 * @param {*} angle
 * @param {*} ref
 */
export function applyMat4(points: any, mat4: Mat4, ref: boolean = true): any {
    if (ref) {
        points.flat(Infinity).forEach((point: { applyMat4: (arg0: any) => void }) => {
            point.applyMat4(mat4);
        });
        return points;
    }
    return applyMat4(clone(points), mat4);
}

/**
 * 简化点集数组，折线，路径
 * @param {*} points 点集数组，折线，路径 ,继承Array
 * @param {*} maxDistance  简化最大距离
 * @param {*} maxAngle  简化最大角度
 */
export function simplifyPointList(points: any, maxDistance = 0.1, maxAngle = (Math.PI / 180) * 5) {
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

// export function
