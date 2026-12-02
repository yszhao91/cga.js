export class Tree<T = any> {
    /**
     * N个子节点
     */
    N: number = 2048;

    /**
     * 最大深度
     */
    maxDepth: number = 8;

    /**
     * 子节点
     */
    children: Array<Tree<T> | undefined>;

    /**
     * 容器，用来放满足该层级条件的数据
     */
    protected readonly items: T[] = [];
    get objects(): readonly T[] {
        return [...this.items];
    }

    constructor(N?: number) {
        this.N = N === undefined ? this.N : N;
        this.children = new Array(this.N);
    }

    add(obj: T): this {
        this.items.push(obj);
        return this;
    }

    remove(obj: T): boolean {
        const index = this.items.indexOf(obj);
        if (index >= 0) {
            this.items.splice(index, 1);
            return true;
        }
        return this.children.some((child) => (child ? child.remove(obj) : false));
    }

    find(condition: T | ((obj: T) => boolean)): T[] {
        const predicate: (obj: T) => boolean =
            typeof condition === 'function'
                ? (condition as (obj: T) => boolean)
                : (obj) => obj === condition;
        const result = this.items.filter(predicate);
        for (const child of this.children) if (child) result.push(...child.find(condition));
        return result;
    }
}
