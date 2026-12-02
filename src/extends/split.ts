import { BufferGeometry, type IGeometry } from '../render/geometry';
import { Plane } from '../struct/3d/Plane';
import type { MeshSplitOptions } from '../alg/mesh-split';
export function splitPlaneGeometry(
    plane: Plane,
    geometry: BufferGeometry,
    options: MeshSplitOptions = {},
) {
    const position = geometry.getAttribute('position');
    if (!position || position.itemSize !== 3)
        throw new RangeError('Mesh requires a position attribute with itemSize 3');
    const data: IGeometry = {
        position: Array.from(position.array),
        index: geometry.index ? Array.from(geometry.index.array) : undefined,
    };
    for (const channel of ['normal', 'uv', 'uv2', 'tangent'] as const) {
        const attribute = geometry.getAttribute(channel);
        if (attribute) data[channel] = Array.from(attribute.array);
    }
    const split = Plane.splitGeometry(plane, data, options);
    const convert = (part: IGeometry) => {
        const result = new BufferGeometry().setFromGeometry(part);
        result.name = geometry.name;
        result.userData = structuredClone(geometry.userData);
        return result;
    };
    return {
        positive: convert(split.positive),
        negative: convert(split.negative),
        common: convert(split.common),
    };
}
