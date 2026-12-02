import type { Vec3 } from '../math/Vec3';

export type DistanceParameter = number | number[];

export interface DistanceResult {
    /** Absolute bound on numerical distance error for iterative curved queries. */
    errorBound?: number;
    iterations?: number;
    rayParameter?: number;
    lineParameter?: number;
    closests: [Vec3, Vec3];
    parameters: [DistanceParameter, DistanceParameter];
    distance: number;
    distanceSqr: number;
    equidistant?: boolean;
    interior?: boolean;
    triangleParameters?: number[];
    rectangleParameters?: number[];
    circleClosest?: Vec3;
    signedDistance?: number; //需要符号距离正负距离
    segmentIndex?: number; //多线段最近位置
    diskClosest?: Vec3;
}

export interface IntersectResult extends DistanceResult {
    interserct?: boolean;
    equals?: boolean;
    intersetctPts: Array<Array<Vec3>>;
}
