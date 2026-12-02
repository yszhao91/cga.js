import { Tree } from './tree';

/**
 *
 */
export class BSP extends Tree {
    constructor() {
        super(2);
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
