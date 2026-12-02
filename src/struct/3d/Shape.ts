import { Polygon } from './Polygon';
import { Segment } from './Segment';
import { Vec3 } from '../../math/Vec3';
import { triangulation } from '../../alg/trianglution';
import { BufferGeometry, type IGeometry } from '../../render/geometry';
export class Shape<T extends Vec3 = Vec3> extends Polygon<T> {
    override readonly kind: import('./GeometryQuery').GeometryKind = 'Shape';
    holes: T[][];
    constructor(points: T[] = [], holes: T[][] = [], normal = Vec3.UnitY) {
        super(points, normal);
        this.holes = holes.map((ring) => ring.map((p) => p.clone() as T));
    }
    triangulate() {
        return triangulation(this.array, this.holes);
    }
    toGeometry(): IGeometry {
        return {
            position: [this.array, ...this.holes].flat().flatMap((p) => [p.x, p.y, p.z]),
            index: this.triangulate(),
        };
    }
    toBufferGeometry() {
        return new BufferGeometry().setFromGeometry(this.toGeometry());
    }
    override clone(): this {
        return new Shape(this.array, this.holes, this.normal) as this;
    }
    override copy(source: Shape<T>): this {
        super.copy(source);
        this.holes = source.holes.map((ring) => ring.map((p) => p.clone() as T));
        return this;
    }
    override containPoint(point: Vec3, tolerance = 1e-8): boolean {
        if (!super.containPoint(point, tolerance)) return false;
        for (const hole of this.holes) {
            if (
                hole.some(
                    (p, i) =>
                        point.distanceSegment(new Segment(p, hole[(i + 1) % hole.length]))
                            .distance <= tolerance,
                )
            )
                return true;
            if (new Polygon(hole).containsPoint(point, tolerance)) return false;
        }
        return true;
    }
    override queryCompound(
        other: import('./GeometryQuery').GeometryQuery<any>,
        options: import('../../alg/curved').CurvedQueryOptions = {},
    ) {
        return this.queryTriangles(other, options);
    }
    private queryTriangles(
        other: import('./GeometryQuery').GeometryQuery<any>,
        options: import('../../alg/curved').CurvedQueryOptions,
    ) {
        const mesh = this.toGeometry(),
            points = [this.array, ...this.holes].flat();
        let best: import('../../alg/result').DistanceResult | undefined;
        for (let i = 0; i < mesh.index!.length; i += 3) {
            const r = new Triangle(
                points[mesh.index![i]],
                points[mesh.index![i + 1]],
                points[mesh.index![i + 2]],
            ).queryDistance(other, options);
            if (!best || r.distance < best.distance) best = r;
        }
        if (!best) throw new RangeError('Shape requires a nondegenerate contour');
        return best;
    }
    override distancePoint(point: Vec3) {
        return this.queryTriangles(point, {});
    }
    override toJSON(): import('./GeometryQuery').GeometryData {
        return { ...super.toJSON(), holes: this.holes.map((ring) => ring.map((p) => p.toArray())) };
    }
}
import { Triangle } from './Triangle';
