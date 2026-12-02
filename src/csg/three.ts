import {
    BufferGeometry,
    Float32BufferAttribute,
    Mesh,
    MeshNormalMaterial,
    type Material,
} from 'three';
import { BSP } from './bsp';
import { Polygon } from './polygon';
import { HVec3 } from '../math/HVec3';
/** BufferGeometry adapter. Mesh input is baked into world coordinates. */
export class ThreeBSP {
    private solid: BSP;
    constructor(source: BufferGeometry | Mesh | BSP) {
        if (source instanceof BSP) {
            this.solid = source.clone();
            return;
        }
        const geometry =
            source instanceof Mesh
                ? (source.updateWorldMatrix(true, false),
                  source.geometry.clone().applyMatrix4(source.matrixWorld))
                : source;
        const position = geometry.getAttribute('position'),
            index = geometry.getIndex();
        if (!position || position.itemSize !== 3)
            throw new RangeError('CSG requires position triangles');
        const count = index?.count ?? position.count;
        if (count % 3) throw new RangeError('CSG requires triangle geometry');
        const faces: Polygon[] = [];
        for (let i = 0; i < count; i += 3) {
            const vertices = Array.from({ length: 3 }, (_, j) => {
                const k = index ? index.getX(i + j) : i + j;
                return new HVec3(position.getX(k), position.getY(k), position.getZ(k));
            });
            try {
                faces.push(new Polygon(vertices));
            } catch (error) {
                if (!(error instanceof RangeError)) throw error;
            }
        }
        this.solid = new BSP(faces);
        if (source instanceof Mesh) geometry.dispose();
    }
    subtract(other: ThreeBSP) {
        return new ThreeBSP(this.solid.sub(other.solid));
    }
    union(other: ThreeBSP) {
        return new ThreeBSP(this.solid.union(other.solid));
    }
    intersect(other: ThreeBSP) {
        return new ThreeBSP(this.solid.intersect(other.solid));
    }
    toGeometry() {
        const position: number[] = [],
            normal: number[] = [];
        for (const face of this.solid.toPolygons())
            for (let i = 1; i + 1 < face.vertices.length; i++)
                for (const point of [face.vertices[0], face.vertices[i], face.vertices[i + 1]]) {
                    position.push(...point.toArray().map((v) => v.toNumber()));
                    normal.push(...face.normal.toArray().map((v) => v.toNumber()));
                }
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
        geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
        geometry.computeBoundingSphere();
        return geometry;
    }
    toMesh(material: Material = new MeshNormalMaterial()) {
        return new Mesh(this.toGeometry(), material);
    }
}
