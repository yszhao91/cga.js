import { Tree } from './tree';
import type { Vec3 } from '../math/Vec3';
import { Polygon } from './3d/Polygon';
import { Segment } from './3d/Segment';
import { recognitionPlane } from '../alg/common';

export interface PolyNode {
    contour: Vec3[];
    parent?: PolyNode;
    children: PolyNode[];
    depth: number;
    isHole: boolean;
}

export class PolyTree extends Tree {
    contours: PolyNode[] = [];
    buildContours(rings: readonly (readonly Vec3[])[], tolerance = 1e-8): this {
        if (!Number.isFinite(tolerance) || tolerance < 0)
            throw new RangeError('Invalid containment tolerance');
        if (!rings.length) {
            this.contours = [];
            return this;
        }
        const plane = recognitionPlane(rings[0] as Vec3[]);
        if (
            rings.some(
                (r) =>
                    r.length < 3 ||
                    r.some((p) => Math.abs(plane.signedDistanceToPoint(p)) > tolerance),
            )
        )
            throw new RangeError('Contours must be nondegenerate and coplanar');
        const entries = rings.map((ring) => {
            const contour = ring.map((p) => p.clone()),
                polygon = new Polygon(contour);
            let area = 0;
            for (let i = 0; i < contour.length; i++)
                area += contour[i]
                    .clone()
                    .cross(contour[(i + 1) % contour.length])
                    .dot(plane.normal);
            return {
                node: { contour, children: [], depth: 0, isHole: false } as PolyNode,
                polygon,
                area: Math.abs(area / 2),
            };
        });
        for (let i = 0; i < entries.length; i++)
            for (let j = 0; j < i; j++)
                for (let a = 0; a < entries[i].node.contour.length; a++)
                    for (let b = 0; b < entries[j].node.contour.length; b++) {
                        const x = entries[i].node.contour,
                            y = entries[j].node.contour;
                        if (
                            new Segment(x[a], x[(a + 1) % x.length]).distanceSegment(
                                new Segment(y[b], y[(b + 1) % y.length]),
                            ).distance <= tolerance
                        )
                            throw new RangeError('Contour boundaries must not intersect or touch');
                    }
        for (const entry of entries) {
            const parents = entries
                .filter(
                    (candidate) =>
                        candidate.area > entry.area &&
                        entry.node.contour.every((p) =>
                            candidate.polygon.containsPoint(p, tolerance),
                        ),
                )
                .sort((a, b) => a.area - b.area);
            if (parents.length) {
                entry.node.parent = parents[0].node;
                parents[0].node.children.push(entry.node);
            }
        }
        const visit = (node: PolyNode, depth: number) => {
            node.depth = depth;
            node.isHole = depth % 2 === 1;
            node.children.forEach((child) => visit(child, depth + 1));
        };
        this.contours = entries.filter((entry) => !entry.node.parent).map((entry) => entry.node);
        this.contours.forEach((node) => visit(node, 0));
        return this;
    }
    containsPoint(point: Vec3, tolerance = 1e-8): boolean {
        const visit = (node: PolyNode): boolean | undefined => {
            if (!new Polygon(node.contour).containsPoint(point, tolerance)) return undefined;
            for (const child of node.children) {
                const result = visit(child);
                if (result !== undefined) return result;
            }
            return !node.isHole;
        };
        return this.contours.some((node) => visit(node) === true);
    }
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
