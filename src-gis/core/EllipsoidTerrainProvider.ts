import { HeightmapTerrainData } from './HeightmapTerrainData';
import type { Ellipsoid } from '../math/ellipsoid';
import { GeographicTilingScheme } from '../scene/GeographicTilingScheme';
import { TerrainProvider, type TileRequest } from '../provider/TerrainProvider';
export interface IEllipsoidTerrainProviderOprion {
    ellipsoid?: Ellipsoid;
}
export class EllipsoidTerrainProvider extends TerrainProvider {
    readonly ready = true;
    readonly tilingScheme: GeographicTilingScheme;
    constructor(options: IEllipsoidTerrainProviderOprion = {}) {
        super();
        this.tilingScheme = new GeographicTilingScheme({ ellipsoid: options.ellipsoid });
    }
    async requestTileGeometry(x: number, y: number, level: number, request?: TileRequest) {
        request?.signal?.throwIfAborted();
        this.tilingScheme.tileXYToRectangle(x, y, level);
        return new HeightmapTerrainData({
            buffer: new Float32Array(16 * 16),
            width: 16,
            height: 16,
        });
    }
}
