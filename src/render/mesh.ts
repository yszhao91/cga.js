/*
 * @Description  :
 * @Author       : 赵耀圣
 * @Q群           : 632839661
 * @Date         : 2020-12-10 15:01:42
 * @LastEditTime : 2021-03-11 09:09:57
 * @FilePath     : \cga.js\src\render\mesh.ts
 */
import { triangulation } from '../alg/trianglution';
import type { Vec2 } from '../math/Vec2';
import { Vec3 } from '../math/Vec3';
import type { Vec4 } from '../math/Vec4';
import { flat, forall } from '../utils/array';
import type { BufferAttribute } from './bufferAttribute';
import { BufferGeometry } from './geometry';
import type { TypedArray } from './types';

/**
 * 网格工具
 */
export class MeshTool {
    static indexable(obj: any[] | any, refIndexInfo = { index: 0 }, force = false) {
        if (obj instanceof Array) {
            for (var i = 0; i < obj.length; i++) MeshTool.indexable(obj[i], refIndexInfo);
        } else if (obj instanceof Object) {
            if (obj.index === undefined) obj.index = refIndexInfo.index++;
            else if (force) obj.index = refIndexInfo.index++;
        }
    }

    static triangListToBuffer(vertices: Vec3[], triangleList: Vec3[]) {
        MeshTool.indexable(triangleList);
        const indices: number[] = [];
        forall(triangleList, (v: Vec3 | any) => {
            indices.push(v.index);
        });
        return MeshTool.toGeoBuffer(vertices, indices);
    }

    /**
     * 顶点纹理坐标所以转化为buffer数据
     * @param {Array<Verctor3|Number>} vertices
     * @param {Array<Number>} indices
     * @param {Array<Verctor2|Number>} uvs
     */
    static toGeoBuffer(
        vertices: BufferAttribute | Array<number | Vec2 | Vec3 | Vec4> | TypedArray,
        indices: number[] | Uint32Array | Uint16Array,
        uvs?: BufferAttribute | TypedArray | Array<Vec2 | number>,
    ): BufferGeometry {
        const geometry = new BufferGeometry();
        geometry.addAttribute('position', vertices, 3);
        geometry.addAttribute(
            'uv',
            uvs || new Float32Array((geometry.getAttribute('position').array.length / 3) * 2),
            2,
        );
        geometry.setIndex(indices);
        return geometry;
    }

    /**
     * 三角剖分后转成几何体
     * 只考虑XY平面
     * @param {*} boundary
     * @param {*} hole
     * @param {*} options
     */
    static trianglutionToGeometryBuffer(
        boundary: any,
        holes: any[] = [],
        options: any = { normal: Vec3.UnitZ },
    ): BufferGeometry {
        var triangles = triangulation(boundary, holes, options);
        var vertices = [...boundary, ...flat(holes)];
        var uvs: any = [];

        vertices.forEach((v) => {
            uvs.push(v.x, v.z);
        });
        var geometry = MeshTool.toGeoBuffer(vertices, triangles, uvs);

        return geometry;
    }
}
