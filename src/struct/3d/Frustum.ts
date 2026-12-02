import { Mat4 } from '../../math/Mat4';
import type { Vec3 } from '../../math/Vec3';
import type { BufferGeometry } from '../../render/geometry';
import { Plane } from './Plane';
import type { Segment } from './Segment';
import { Sphere } from './Sphere';

const _sphere = new Sphere();
/**
 * 视锥体
 */
export class Frustum {
    planes: Plane[] = [
        new Plane(),
        new Plane(),
        new Plane(),
        new Plane(),
        new Plane(),
        new Plane(),
    ];

    constructor() {}

    get front(): Plane {
        return this.planes[0];
    }
    get back(): Plane {
        return this.planes[1];
    }
    get top(): Plane {
        return this.planes[2];
    }
    get bottom(): Plane {
        return this.planes[3];
    }
    get left(): Plane {
        return this.planes[4];
    }
    get right(): Plane {
        return this.planes[5];
    }

    /**
     * 从投影矩阵计算视锥体
     * @param m
     * @returns
     */
    setFromProjectionMatrix(m: Mat4) {
        const planes = this.planes;
        const me = m.elements;
        const me0 = me[0],
            me1 = me[1],
            me2 = me[2],
            me3 = me[3];
        const me4 = me[4],
            me5 = me[5],
            me6 = me[6],
            me7 = me[7];
        const me8 = me[8],
            me9 = me[9],
            me10 = me[10],
            me11 = me[11];
        const me12 = me[12],
            me13 = me[13],
            me14 = me[14],
            me15 = me[15];

        planes[0].setComponents(me3 + me2, me7 + me6, me11 + me10, me15 + me14).normalize();
        planes[1].setComponents(me3 - me2, me7 - me6, me11 - me10, me15 - me14).normalize();
        planes[2].setComponents(me3 - me1, me7 - me5, me11 - me9, me15 - me13).normalize();
        planes[3].setComponents(me3 + me1, me7 + me5, me11 + me9, me15 + me13).normalize();
        planes[4].setComponents(me3 + me0, me7 + me4, me11 + me8, me15 + me12).normalize();
        planes[5].setComponents(me3 - me0, me7 - me4, me11 - me8, me15 - me12).normalize();

        return this;
    }

    static fromProjectionMatrix(m: Mat4) {
        return new Frustum().setFromProjectionMatrix(m);
    }

    /** fov is the vertical field of view in radians. OpenGL depth range [-1, 1]. */
    setFromPerspective(
        position: Vec3,
        target: Vec3,
        up: Vec3,
        fov: number,
        aspect: number,
        near: number,
        far: number,
    ) {
        const direction = target.clone().sub(position);
        if (
            ![
                ...position.toArray(),
                ...target.toArray(),
                ...up.toArray(),
                fov,
                aspect,
                near,
                far,
            ].every(Number.isFinite) ||
            fov <= 0 ||
            fov >= Math.PI ||
            aspect <= 0 ||
            near <= 0 ||
            far <= near ||
            direction.lengthSq() === 0 ||
            up.clone().cross(direction).lengthSq() === 0
        )
            throw new RangeError('Invalid perspective camera');
        const top = near * Math.tan(fov / 2);
        const world = new Mat4().lookAt(position, target, up).setPosition(position);
        const projection = new Mat4().makePerspective(
            -top * aspect,
            top * aspect,
            top,
            -top,
            near,
            far,
        );
        return this.setFromProjectionMatrix(projection.multiply(world.invert()));
    }

    intersectsObject(geometry: BufferGeometry, mat: Mat4) {
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();

        _sphere.copy(geometry.boundingSphere!).applyMat4(mat);

        return this.intersectsSphere(_sphere);
    }

    // intersectsSprite(sprite) {

    //     _sphere.center.set(0, 0, 0);
    //     _sphere.radius = 0.7071067811865476;
    //     _sphere.applyMatrix4(sprite.matrixWorld);

    //     return this.intersectsSphere(_sphere);

    // }

    intersectsSphere(sphere: Sphere) {
        const planes = this.planes;
        const center = sphere.center;
        const negRadius = -sphere.radius;

        for (let i = 0; i < 6; i++) {
            const distance = planes[i].signedDistanceToPoint(center);

            if (distance < negRadius) {
                return false;
            }
        }

        return true;
    }

    intersectsSphereComponents(cx: number, cy: number, cz: number, radius: number) {
        _sphere.setComponents(cx, cy, cz, radius);

        return this.intersectsSphere(_sphere);
    }

    containsPoint(point: Vec3) {
        const planes = this.planes;

        for (let i = 0; i < 6; i++) {
            if (planes[i].signedDistanceToPoint(point) < 0) {
                return false;
            }
        }

        return true;
    }

    /** Clip a segment against all six half spaces. Returns independent endpoints, or null. */
    intersectSegment(segment: Segment | Vec3[]): Vec3[] | null {
        if (segment.length !== 2) throw new RangeError('Expected two segment endpoints');
        const a = segment[0],
            b = segment[1];
        let enter = 0,
            exit = 1;
        for (const plane of this.planes) {
            const da = plane.signedDistanceToPoint(a),
                db = plane.signedDistanceToPoint(b);
            if (da < 0 && db < 0) return null;
            if (da < 0 !== db < 0) {
                const t = da / (da - db);
                if (da < 0) enter = Math.max(enter, t);
                else exit = Math.min(exit, t);
                if (enter > exit) return null;
            }
        }
        return [a.clone().lerp(b, enter), a.clone().lerp(b, exit)];
    }

    simpleIntersectVS(vs: Vec3[]) {
        const res: Vec3[] = [];
        if (vs.length === 1 && this.containsPoint(vs[0])) return [vs[0].clone()];
        for (let i = 1; i < vs.length; i++) {
            const clipped = this.intersectSegment([vs[i - 1], vs[i]]);
            if (!clipped) continue;
            for (const p of clipped)
                if (!res.length || p.distanceToSquared(res.at(-1)!) > 1e-24) res.push(p);
        }
        return res;
    }

    copy(frustum: Frustum): this {
        this.planes.forEach((plane, i) => plane.copy(frustum.planes[i]));
        return this;
    }

    clone() {
        return new (this as any).constructor().copy(this);
    }
}
