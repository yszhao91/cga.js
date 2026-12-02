import type { Vec3 } from '../math/Vec3';
import { Tree } from './tree';

interface Node {
    point: Vec3;
    axis: 'x' | 'y' | 'z';
    left?: Node;
    right?: Node;
}

/** Lazily rebuilt balanced 3D k-d tree. Coordinates are copied on insertion. */
export class KdTree extends Tree<Vec3> {
    private root?: Node;
    private dirty = true;
    constructor(points: readonly Vec3[] = []) {
        super(2);
        points.forEach((point) => this.add(point));
    }
    get size(): number {
        return this.items.length;
    }
    get objects(): readonly Vec3[] {
        return this.items.map((point) => point.clone());
    }
    add(point: Vec3): this {
        if (![point.x, point.y, point.z].every(Number.isFinite))
            throw new RangeError('Coordinates must be finite');
        this.items.push(point.clone());
        this.dirty = true;
        return this;
    }
    remove(point: Vec3): boolean {
        const index = this.items.findIndex((value) => value.equals(point));
        if (index < 0) return false;
        this.items.splice(index, 1);
        this.dirty = true;
        return true;
    }
    find(condition: Vec3 | ((point: Vec3) => boolean)): Vec3[] {
        const predicate =
            typeof condition === 'function' ? condition : (point: Vec3) => point.equals(condition);
        return super.find(predicate).map((point) => point.clone());
    }
    private rebuild(): void {
        if (!this.dirty) return;
        const create = (points: Vec3[], depth: number): Node | undefined => {
            if (!points.length) return undefined;
            const axis = (['x', 'y', 'z'] as const)[depth % 3];
            points.sort((a, b) => a[axis] - b[axis]);
            const middle = points.length >> 1;
            return {
                point: points[middle],
                axis,
                left: create(points.slice(0, middle), depth + 1),
                right: create(points.slice(middle + 1), depth + 1),
            };
        };
        this.root = create([...this.items], 0);
        this.dirty = false;
    }
    nearest(point: Vec3, count: number = 1): Vec3[] {
        if (!Number.isInteger(count) || count < 1)
            throw new RangeError('Count must be a positive integer');
        this.rebuild();
        const best: Array<{ point: Vec3; squared: number }> = [];
        const visit = (node?: Node): void => {
            if (!node) return;
            const squared = node.point.distanceToSquared(point);
            best.push({ point: node.point, squared });
            best.sort((a, b) => a.squared - b.squared);
            if (best.length > count) best.pop();
            const delta = point[node.axis] - node.point[node.axis];
            visit(delta <= 0 ? node.left : node.right);
            if (best.length < count || delta * delta <= best[best.length - 1].squared)
                visit(delta <= 0 ? node.right : node.left);
        };
        visit(this.root);
        return best.map((entry) => entry.point.clone());
    }
    range(min: Vec3, max: Vec3): Vec3[] {
        this.rebuild();
        const output: Vec3[] = [];
        const visit = (node?: Node): void => {
            if (!node) return;
            if (
                node.point.x >= min.x &&
                node.point.x <= max.x &&
                node.point.y >= min.y &&
                node.point.y <= max.y &&
                node.point.z >= min.z &&
                node.point.z <= max.z
            )
                output.push(node.point.clone());
            if (min[node.axis] <= node.point[node.axis]) visit(node.left);
            if (max[node.axis] >= node.point[node.axis]) visit(node.right);
        };
        visit(this.root);
        return output;
    }
}
