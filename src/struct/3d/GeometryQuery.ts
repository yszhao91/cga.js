import type { DistanceResult } from '../../alg/result';
import type { Vec3 } from '../../math/Vec3';

/** Shared contract of the basic geometric primitives. Set/copy mutate and chain;
 * clone owns its coordinates; queries do not mutate either operand. */
export interface GeometryQuery<T> {
    readonly kind: GeometryKind;
    copy(source: T): this;
    clone(): T;
    distancePoint(point: Vec3): DistanceResult;
    queryDistance(
        other: GeometryQuery<any>,
        options?: import('../../alg/curved').CurvedQueryOptions,
    ): DistanceResult;
    toJSON(): GeometryData;
}

export type GeometryKind =
    | 'Point'
    | 'Line'
    | 'Ray'
    | 'Segment'
    | 'Triangle'
    | 'Plane'
    | 'Rectangle'
    | 'Circle'
    | 'Disk'
    | 'Sphere'
    | 'Capsule'
    | 'Box'
    | 'Polyline'
    | 'Polygon'
    | 'Shape';

export interface GeometryData {
    kind: GeometryKind;
    vertices: number[][];
    normal?: number[];
    radius?: number;
    w?: number;
    startAngle?: number;
    lengthAngle?: number;
    empty?: boolean;
    holes?: number[][][];
}
