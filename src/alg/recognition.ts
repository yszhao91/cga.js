import { recognitionPlane as recognize } from './common';
import type { Vec3 } from '../math/Vec3';

import type { Plane } from '../struct/3d/Plane';

import type { Polygon } from '../struct/3d/Polygon';

/**
 * 计算共面点集所在的平面 前提是所有的点都在一个平面上
 * @param {Array<Vec3>} points
 */
export function recognitionPlane(points: Vec3[]): Plane {
    return recognize(points);
}

/**
 * robust 识别出点集或者多边形的法线
 * @param {Polygon|Array<Point|Vector3>} points
 * @returns {Vector3} 法线
 */
export function recognitionPolygonNormal<T>(points: Polygon<T> | Vec3[] | any) {
    return recognitionPlane(Array.isArray(points) ? points : points.array).normal;
}
