/** @deprecated Use ArrayList for new collections. Native array behavior is retained. */
export class ArrayObject<T = any> extends Array<T> {
    static get [Symbol.species]() {
        return Array;
    }
    get(index: number): T | undefined {
        return this.at(index);
    }
    get first() {
        return this[0];
    }
    get last() {
        return this.at(-1);
    }
    forall(callback: (value: T) => void) {
        const seen = new WeakSet<object>();
        const visit = (array: unknown[]) => {
            if (seen.has(array)) return;
            seen.add(array);
            for (const value of array) {
                callback(value as T);
                if (Array.isArray(value)) visit(value);
            }
        };
        visit(this);
    }
    clone(): ArrayObject<T> {
        const copy = (value: any): any =>
            value && typeof value.clone === 'function'
                ? value.clone()
                : Array.isArray(value)
                  ? value.map(copy)
                  : value !== null && typeof value === 'object'
                    ? structuredClone(value)
                    : value;
        const result = new ArrayObject<T>();
        for (const value of this) result.push(copy(value));
        return result;
    }
    classify(predicate: (value: T, representative: T, group: T[]) => boolean): T[][] {
        const groups: T[][] = [];
        for (const value of this) {
            const group = groups.find((group) => predicate(value, group[0], group));
            if (group) group.push(value);
            else groups.push([value]);
        }
        return groups;
    }
    unique(equal: (a: T, b: T) => boolean, compare?: (a: T, b: T) => number): this {
        if (compare) this.sort(compare);
        for (let i = 0; i < this.length; i++)
            for (let j = i + 1; j < this.length; j++)
                if (equal(this[i], this[j])) this.splice(j--, 1);
        return this;
    }
}
