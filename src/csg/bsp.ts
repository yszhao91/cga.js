import { Node } from './node';
import type { Polygon } from './polygon';

/** BSP solid booleans on closed, consistently outward oriented convex polygon faces. */
export class BSP {
    tree: Node;
    constructor(faces: readonly Polygon[] = []) {
        this.tree = new Node(faces);
    }
    toPolygons() {
        return this.tree.allPolygons();
    }
    clone() {
        return new BSP(this.toPolygons());
    }
    inverse() {
        const result = this.clone();
        result.tree.invert();
        return result;
    }
    sub(other: BSP) {
        if (!this.toPolygons().length || !other.toPolygons().length) return this.clone();
        const a = this.tree.clone(),
            b = other.tree.clone();
        a.invert();
        a.clipTo(b);
        b.clipTo(a);
        b.invert();
        b.clipTo(a);
        b.invert();
        a.build(b.allPolygons());
        a.invert();
        return new BSP(a.allPolygons());
    }
    subtract(other: BSP) {
        return this.sub(other);
    }
    union(other: BSP) {
        if (!this.toPolygons().length) return other.clone();
        if (!other.toPolygons().length) return this.clone();
        const a = this.tree.clone(),
            b = other.tree.clone();
        a.clipTo(b);
        b.clipTo(a);
        b.invert();
        b.clipTo(a);
        b.invert();
        a.build(b.allPolygons());
        return new BSP(a.allPolygons());
    }
    intersect(other: BSP) {
        if (!this.toPolygons().length || !other.toPolygons().length) return new BSP();
        const a = this.tree.clone(),
            b = other.tree.clone();
        a.invert();
        b.clipTo(a);
        b.invert();
        a.clipTo(b);
        b.clipTo(a);
        a.build(b.allPolygons());
        a.invert();
        return new BSP(a.allPolygons());
    }
}
