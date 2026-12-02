import type { Vec3 } from '../math/Vec3';
import { Tree } from './tree';

interface Cell {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    points: Vec3[];
    children: Cell[];
}

/** Balanced-by-subdivision XY quadtree, with lazy rebuilds after edits. */
export class QuadTree extends Tree<Vec3> {
    private root?: Cell;
    private dirty = true;
    constructor(
        points: readonly Vec3[] = [],
        private readonly capacity: number = 16,
    ) {
        super(4);
        if (!Number.isInteger(capacity) || capacity < 1)
            throw new RangeError('Capacity must be positive');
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
        const index = this.items.findIndex((p) => p.equals(point));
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
        const create = (points: Vec3[], depth: number): Cell => {
            let minX = Infinity,
                minY = Infinity,
                maxX = -Infinity,
                maxY = -Infinity;
            for (const p of points) {
                minX = Math.min(minX, p.x);
                minY = Math.min(minY, p.y);
                maxX = Math.max(maxX, p.x);
                maxY = Math.max(maxY, p.y);
            }
            const cell: Cell = { minX, minY, maxX, maxY, points, children: [] };
            if (
                points.length <= this.capacity ||
                depth >= this.maxDepth ||
                (minX === maxX && minY === maxY)
            )
                return cell;
            const x = (minX + maxX) / 2,
                y = (minY + maxY) / 2;
            const groups: Vec3[][] = [[], [], [], []];
            for (const p of points) groups[(p.x > x ? 1 : 0) + (p.y > y ? 2 : 0)].push(p);
            cell.children = groups
                .filter((group) => group.length)
                .map((group) => create(group, depth + 1));
            cell.points = [];
            return cell;
        };
        this.root = this.items.length ? create([...this.items], 0) : undefined;
        this.dirty = false;
    }
    range(min: Vec3, max: Vec3): Vec3[] {
        this.rebuild();
        const output: Vec3[] = [];
        const visit = (cell?: Cell): void => {
            if (
                !cell ||
                cell.maxX < min.x ||
                cell.minX > max.x ||
                cell.maxY < min.y ||
                cell.minY > max.y
            )
                return;
            output.push(
                ...cell.points
                    .filter((p) => p.x >= min.x && p.x <= max.x && p.y >= min.y && p.y <= max.y)
                    .map((p) => p.clone()),
            );
            cell.children.forEach(visit);
        };
        visit(this.root);
        return output;
    }
    nearest(point: Vec3, count: number = 1): Vec3[] {
        if (!Number.isInteger(count) || count < 1) throw new RangeError('Count must be positive');
        this.rebuild();
        const best: Array<{ point: Vec3; squared: number }> = [];
        const bound = (cell: Cell) =>
            Math.max(cell.minX - point.x, 0, point.x - cell.maxX) ** 2 +
            Math.max(cell.minY - point.y, 0, point.y - cell.maxY) ** 2;
        const visit = (cell?: Cell): void => {
            if (!cell || (best.length === count && bound(cell) > best[best.length - 1].squared))
                return;
            for (const p of cell.points) {
                best.push({ point: p, squared: (p.x - point.x) ** 2 + (p.y - point.y) ** 2 });
                best.sort((a, b) => a.squared - b.squared);
                if (best.length > count) best.pop();
            }
            [...cell.children].sort((a, b) => bound(a) - bound(b)).forEach(visit);
        };
        visit(this.root);
        return best.map((entry) => entry.point.clone());
    }
}

/** @deprecated Historical misspelling; use QuadTree. */
export { QuadTree as QuatTree };
