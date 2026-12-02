import type { Rectangle } from './Rectangle';
import { Cartographic } from './Cartographic';
import { Ellipsoid } from '../math/ellipsoid';
import type { IGeometry } from '../../src/render/geometry';
export interface HeightmapOptions {
    buffer: ArrayLike<number>;
    width: number;
    height: number;
    heightScale?: number;
    heightOffset?: number;
}
/** Samples run west to east, rows north to south. Heights are meters on WGS84. */
export class HeightmapTerrainData {
    readonly buffer: Float64Array;
    readonly width: number;
    readonly height: number;
    constructor(options: HeightmapOptions) {
        const { width, height, buffer } = options;
        if (
            ![width, height].every((v) => Number.isSafeInteger(v) && v >= 2) ||
            buffer.length !== width * height
        )
            throw new RangeError('Invalid heightmap dimensions');
        this.width = width;
        this.height = height;
        const scale = options.heightScale ?? 1,
            offset = options.heightOffset ?? 0;
        this.buffer = Float64Array.from(buffer, (v) => v * scale + offset);
        if (!this.buffer.every(Number.isFinite)) throw new RangeError('Heights must be finite');
    }
    interpolateHeight(
        rectangle: Rectangle,
        longitude: number,
        latitude: number,
    ): number | undefined {
        if (!rectangle.contains(new Cartographic(longitude, latitude))) return undefined;
        if (rectangle.width <= 0 || rectangle.height <= 0)
            throw new RangeError('Heightmap requires a nonempty rectangle');
        let dx = longitude - rectangle.west;
        if (dx < 0) dx += Math.PI * 2;
        const x = Math.max(0, Math.min(this.width - 1, (dx / rectangle.width) * (this.width - 1))),
            y = Math.max(
                0,
                Math.min(
                    this.height - 1,
                    ((rectangle.north - latitude) / rectangle.height) * (this.height - 1),
                ),
            );
        const ix = Math.min(this.width - 2, Math.floor(x)),
            iy = Math.min(this.height - 2, Math.floor(y)),
            u = x - ix,
            v = y - iy,
            k = iy * this.width + ix;
        return (
            (1 - v) * ((1 - u) * this.buffer[k] + u * this.buffer[k + 1]) +
            v * ((1 - u) * this.buffer[k + this.width] + u * this.buffer[k + this.width + 1])
        );
    }
    createMesh(rectangle: Rectangle, ellipsoid: Ellipsoid = Ellipsoid.WGS84): IGeometry {
        const position: number[] = [],
            normal: number[] = [],
            uv: number[] = [],
            index: number[] = [];
        for (let y = 0; y < this.height; y++)
            for (let x = 0; x < this.width; x++) {
                const u = x / (this.width - 1),
                    v = y / (this.height - 1),
                    longitude = rectangle.west + u * rectangle.width,
                    latitude = rectangle.north - v * rectangle.height;
                const p = ellipsoid.cartographicToCartesian(
                    new Cartographic(longitude, latitude, this.buffer[y * this.width + x]),
                );
                position.push(p.x, p.y, p.z);
                const n = ellipsoid.geodeticSurfaceNormal(p);
                normal.push(n.x, n.y, n.z);
                uv.push(u, 1 - v);
                if (x + 1 < this.width && y + 1 < this.height) {
                    const k = y * this.width + x;
                    index.push(k, k + this.width, k + 1, k + 1, k + this.width, k + this.width + 1);
                }
            }
        return { position, normal, uv, index };
    }
}
