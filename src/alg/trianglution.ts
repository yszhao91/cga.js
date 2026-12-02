import earcut from 'earcut';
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
 * 三角剖分  earcut.js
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
    let rings = [boundary, ...holes];
    if (feature === 'xyz') {
        const normal = (options.normal || recognitionPlane(boundary).normal).clone().normalize();
        if (!normal.lengthSq()) throw new RangeError('Triangulation normal must be non-zero');
        rings = rings.map((ring) =>
            ring.map((p) => p.clone().applyQuat(new Quat().setFromUnitVecs(normal, Vec3.UnitZ))),
        );
    }
    const axes = feature === 'xyz' ? 'xy' : feature,
        coordinates: number[] = [],
        holeIndices: number[] = [];
    for (let i = 0; i < rings.length; i++) {
        if (i) holeIndices.push(coordinates.length / 2);
        for (const p of rings[i]) coordinates.push((p as any)[axes[0]], (p as any)[axes[1]]);
    }
    return earcut(coordinates, holeIndices, 2);
}
