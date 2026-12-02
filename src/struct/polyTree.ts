import { Tree } from './tree';

export class PolyTree extends Tree {
    constructor() {
        super();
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
