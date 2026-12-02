import { Tree } from './tree';
import { Plane } from './3d/Plane';
import { Vec3 } from '../math/Vec3';

/**
 *
 */
export class BSP<T = any> extends Tree<T> {
    plane?: Plane;
    constructor() {
        super(2);
    }
    /** Classify whole objects; straddling objects stay at the dividing node. */
    partition(plane: Plane, classify: (value: T, plane: Plane) => number): this {
        this.plane = plane.clone();
        const positive = new BSP<T>(),
            negative = new BSP<T>(),
            common: T[] = [];
        for (const value of this.items) {
            const side = classify(value, this.plane);
            if (!Number.isFinite(side)) throw new RangeError('Classification must be finite');
            if (side > 0) positive.add(value);
            else if (side < 0) negative.add(value);
            else common.push(value);
        }
        this.items.splice(0, this.items.length, ...common);
        this.children = [positive, negative];
        return this;
    }
    static fromPoints(points: readonly Vec3[], leafSize = 16): BSP<Vec3> {
        if (
            !Number.isSafeInteger(leafSize) ||
            leafSize < 1 ||
            points.some((p) => ![p.x, p.y, p.z].every(Number.isFinite))
        )
            throw new RangeError('Invalid BSP input');
        const build = (values: Vec3[], depth: number): BSP<Vec3> => {
            const node = new BSP<Vec3>();
            values.forEach((p) => node.add(p));
            if (values.length <= leafSize) return node;
            const axis = (['x', 'y', 'z'] as const)[depth % 3],
                sorted = [...values].sort((a, b) => a[axis] - b[axis]),
                position = sorted[Math.floor(sorted.length / 2)],
                normal = axis === 'x' ? Vec3.UnitX : axis === 'y' ? Vec3.UnitY : Vec3.UnitZ;
            node.partition(Plane.setFromPointNormal(position, normal), (point, plane) =>
                plane.signedDistanceToPoint(point),
            );
            node.children = [
                build(node.pos!.objects as Vec3[], depth + 1),
                build(node.neg!.objects as Vec3[], depth + 1),
            ];
            return node;
        };
        return build(
            points.map((p) => p.clone()),
            0,
        );
    }
    /** Visit the containing leaf plus every ancestor's straddling objects. */
    queryPoint(point: Vec3): T[] {
        if (!this.plane) return [...this.items];
        const side = this.plane.signedDistanceToPoint(point),
            child = this.children[side >= 0 ? 0 : 1] as BSP<T> | undefined;
        return [...this.items, ...(child?.queryPoint(point) ?? [])];
    }

    get pos() {
        return this.children[0];
    }

    get neg() {
        return this.children[1];
    }
    add(obj: any): this {
        return super.add(obj);
    }
    remove(obj: any): boolean {
        return super.remove(obj);
    }
    find(condition: any): any[] {
        return super.find(condition);
    }
}
