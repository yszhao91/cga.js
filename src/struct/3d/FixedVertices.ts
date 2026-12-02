import { distance as queryGeometryDistance } from '../../alg/query';
import type { Vec3 } from '../../math/Vec3';

/** A fixed-size geometry owns its vertices; array operations cannot change its arity. */
export abstract class FixedVertices implements Iterable<Vec3> {
    queryDistance(
        other: import('../../struct/3d/GeometryQuery').GeometryQuery<any>,
        options: import('../../alg/curved').CurvedQueryOptions = {},
    ): import('../../alg/result').DistanceResult {
        return queryGeometryDistance(
            this as unknown as import('../../struct/3d/GeometryQuery').GeometryQuery<any>,
            other,
            options,
        );
    }

    readonly [index: number]: Vec3;
    protected readonly vertices: Vec3[];
    protected constructor(points: readonly Vec3[]) {
        this.vertices = points.map((point) => point.clone());
        for (let i = 0; i < points.length; i++) {
            Object.defineProperty(this, i, { enumerable: true, get: () => this.vertices[i] });
        }
    }
    get length(): number {
        return this.vertices.length;
    }
    [Symbol.iterator](): IterableIterator<Vec3> {
        return this.vertices[Symbol.iterator]();
    }
    map<T>(callback: (point: Vec3, index: number) => T): T[] {
        return this.vertices.map(callback);
    }
    forEach(callback: (point: Vec3, index: number) => void): void {
        this.vertices.forEach(callback);
    }
    slice(start?: number, end?: number): Vec3[] {
        return this.vertices.slice(start, end);
    }
    toArray(): Vec3[] {
        return this.vertices.map((point) => point.clone());
    }
}
