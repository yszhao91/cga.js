import { Tree } from './tree';

interface Node<T> {
    value: T;
    left?: Node<T>;
    right?: Node<T>;
}

/** Balanced binary search tree, rebuilt after edits. Equal keys retain duplicates. */
export class BTree<T = number> extends Tree<T> {
    private root?: Node<T>;
    private dirty = true;
    constructor(
        private readonly compare: (a: T, b: T) => number = (a, b) => (a < b ? -1 : a > b ? 1 : 0),
    ) {
        super(2);
    }
    add(value: T): this {
        super.add(value);
        this.dirty = true;
        return this;
    }
    remove(value: T): boolean {
        const removed = super.remove(value);
        this.dirty ||= removed;
        return removed;
    }
    find(condition: T | ((value: T) => boolean)): T[] {
        if (typeof condition === 'function') return super.find(condition);
        if (this.dirty) {
            const sorted = [...this.objects].sort(this.compare);
            const create = (lo: number, hi: number): Node<T> | undefined => {
                if (lo >= hi) return undefined;
                const mid = (lo + hi) >> 1;
                return { value: sorted[mid], left: create(lo, mid), right: create(mid + 1, hi) };
            };
            this.root = create(0, sorted.length);
            this.dirty = false;
        }
        const output: T[] = [];
        const visit = (node?: Node<T>): void => {
            if (!node) return;
            const order = this.compare(condition, node.value);
            if (order === 0) output.push(node.value);
            if (order <= 0) visit(node.left);
            if (order >= 0) visit(node.right);
        };
        visit(this.root);
        // Generic child containers remain part of the shared Tree contract.
        for (const child of this.children) if (child) output.push(...child.find(condition));
        return output;
    }
}
