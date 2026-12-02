import type { Vec3 } from '../math/Vec3';
import type { Skeleton } from './skeleton';
export interface SolveOptions {
    iterations?: number;
    tolerance?: number;
}
export interface SolveResult {
    converged: boolean;
    iterations: number;
    distance: number;
}
export interface ISolver {
    updateTarget(target: Vec3): this;
    solveIK(skeleton: Skeleton, target?: Vec3, options?: SolveOptions): SolveResult;
}
