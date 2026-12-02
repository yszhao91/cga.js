import { triangulateRings } from './ear-triangulation';
import { Quat } from '../math/Quat';
import { Vec3 } from '../math/Vec3';
import { recognitionPlane } from './common';

export type AxisPlane = 'xy' | 'xz' | 'yz' | 'xyz';

export interface ITriangulationOption {
    feature?: AxisPlane;
    dim?: number;
    normal?: Vec3;
}

/**
 * 自有 TypeScript 三角剖分：耳切法与可见桥孔洞连接。
 * @param {Array} boundary 边界
 * @param {Array<Array>} holes 洞的数组
 * @param {options:{feature,dim,normal}} feature 选择平平面
 * @returns {Array<Number>} 三角形索引数组
 */
export function triangulation(
    boundary: Vec3[],
    holes: Vec3[][] = [],
    options: ITriangulationOption = {},
): number[] {
    if (boundary.length < 3) return [];
    const feature = options.feature || 'xyz';
    if (!['xy', 'xz', 'yz', 'xyz'].includes(feature))
        throw new RangeError('Invalid projection feature');
    if ([boundary, ...holes].flat().some((p) => ![p.x, p.y, p.z].every(Number.isFinite)))
        throw new RangeError('Triangulation coordinates must be finite');
    let rings = [boundary, ...holes];
    if (feature === 'xyz') {
        const normal = (options.normal || recognitionPlane(boundary).normal).clone().normalize();
        if (!normal.lengthSq() || ![normal.x, normal.y, normal.z].every(Number.isFinite))
            throw new RangeError('Triangulation normal must be finite and non-zero');
        if (rings.flat().some((p) => Math.abs(p.clone().sub(boundary[0]).dot(normal)) > 1e-6))
            throw new RangeError('Triangulation rings must be coplanar');
        rings = rings.map((ring) =>
            ring.map((p) => p.clone().applyQuat(new Quat().setFromUnitVecs(normal, Vec3.UnitZ))),
        );
    }
    const axes = feature === 'xyz' ? 'xy' : feature,
        origin = rings[0][0];
    return triangulateRings(
        rings.map((ring) =>
            ring.map((p) => ({
                X: (p as any)[axes[0]] - (origin as any)[axes[0]],
                Y: (p as any)[axes[1]] - (origin as any)[axes[1]],
            })),
        ),
    );
}
