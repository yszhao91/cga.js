import type { GeometryQuery } from '../struct/3d/GeometryQuery';
import { reverseDistance } from './queries';
import type { DistanceResult } from './result';

/** Uniform entry point; also resolves symmetric queries defined on one operand. */
export function distance(
    a: GeometryQuery<any>,
    b: GeometryQuery<any>,
    options: import('./curved').CurvedQueryOptions = {},
): DistanceResult {
    const name = (value: GeometryQuery<any>) => value.kind;
    if (typeof (a as any).queryCurved === 'function') return (a as any).queryCurved(b, options);
    if (typeof (b as any).queryCurved === 'function')
        return reverseDistance((b as any).queryCurved(a, options));
    if (typeof (a as any).queryCompound === 'function') return (a as any).queryCompound(b, options);
    if (typeof (b as any).queryCompound === 'function')
        return reverseDistance((b as any).queryCompound(a, options));
    const first = (a as any)['distance' + name(b)];
    if (typeof first === 'function') return first.call(a, b);
    const second = (b as any)['distance' + name(a)];
    if (typeof second === 'function') return reverseDistance(second.call(b, a));
    throw new RangeError(`Unsupported distance query: ${name(a)} / ${name(b)}`);
}

export function intersects(
    a: GeometryQuery<any>,
    b: GeometryQuery<any>,
    tolerance: number = 1e-8,
): boolean {
    if (tolerance < 0 || !Number.isFinite(tolerance))
        throw new RangeError('Tolerance must be finite and non-negative');
    return distance(a, b).distance <= tolerance;
}
