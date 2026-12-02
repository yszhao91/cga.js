import { Segment } from '../struct/3d/Segment';
/** Compose unordered segments into oriented chains, preserving all input objects. */
export function compose(segments: readonly Segment[], tolerance = 1e-8): Segment[][] {
    if (!Number.isFinite(tolerance) || tolerance < 0)
        throw new RangeError('Invalid joining tolerance');
    const remaining = segments.map((s) => s.clone()),
        chains: Segment[][] = [];
    while (remaining.length) {
        const chain = [remaining.shift()!];
        let changed = true;
        while (changed) {
            changed = false;
            for (let i = 0; i < remaining.length; i++) {
                const segment = remaining[i],
                    head = chain[0].p0,
                    tail = chain.at(-1)!.p1;
                if (segment.p0.distanceTo(tail) <= tolerance) chain.push(segment);
                else if (segment.p1.distanceTo(tail) <= tolerance)
                    chain.push(new Segment(segment.p1, segment.p0));
                else if (segment.p1.distanceTo(head) <= tolerance) chain.unshift(segment);
                else if (segment.p0.distanceTo(head) <= tolerance)
                    chain.unshift(new Segment(segment.p1, segment.p0));
                else continue;
                remaining.splice(i, 1);
                changed = true;
                break;
            }
        }
        chains.push(chain);
    }
    return chains;
}
