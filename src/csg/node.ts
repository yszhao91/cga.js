import type { Polygon } from './polygon';

export class Node {
    front?: Node;
    back?: Node;
    divider?: Polygon;
    polygons: Polygon[] = [];
    constructor(polygons: readonly Polygon[] = []) {
        this.build(polygons);
    }
    clone(): Node {
        const node = new Node();
        node.divider = this.divider?.clone();
        node.polygons = this.polygons.map((p) => p.clone());
        node.front = this.front?.clone();
        node.back = this.back?.clone();
        return node;
    }
    invert() {
        this.polygons.forEach((p) => p.flip());
        this.divider?.flip();
        this.front?.invert();
        this.back?.invert();
        [this.front, this.back] = [this.back, this.front];
        return this;
    }
    clipPolygons(polygons: readonly Polygon[]): Polygon[] {
        if (!this.divider) return polygons.map((p) => p.clone());
        let front: Polygon[] = [],
            back: Polygon[] = [];
        for (const p of polygons) this.divider.splitPolygon(p, front, back, front, back);
        if (this.front) front = this.front.clipPolygons(front);
        back = this.back ? this.back.clipPolygons(back) : [];
        return front.concat(back);
    }
    clipTo(node: Node) {
        this.polygons = node.clipPolygons(this.polygons);
        this.front?.clipTo(node);
        this.back?.clipTo(node);
        return this;
    }
    allPolygons(): Polygon[] {
        return [
            ...this.polygons.map((p) => p.clone()),
            ...(this.front?.allPolygons() ?? []),
            ...(this.back?.allPolygons() ?? []),
        ];
    }
    build(polygons: readonly Polygon[]) {
        if (!polygons.length) return this;
        this.divider ??= polygons[0].clone();
        const front: Polygon[] = [],
            back: Polygon[] = [];
        for (const p of polygons)
            this.divider.splitPolygon(p, this.polygons, this.polygons, front, back);
        if (front.length) (this.front ??= new Node()).build(front);
        if (back.length) (this.back ??= new Node()).build(back);
        return this;
    }
}
