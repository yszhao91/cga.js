import type { GeographicTilingScheme } from '../scene/GeographicTilingScheme';
import type { HeightmapTerrainData } from '../core/HeightmapTerrainData';
export interface TileRequest {
    signal?: AbortSignal;
}
export abstract class TerrainProvider {
    abstract readonly tilingScheme: GeographicTilingScheme;
    abstract readonly ready: boolean;
    abstract requestTileGeometry(
        x: number,
        y: number,
        level: number,
        request?: TileRequest,
    ): Promise<HeightmapTerrainData>;
    getTileDataAvailable(x: number, y: number, level: number) {
        try {
            this.tilingScheme.tileXYToRectangle(x, y, level);
            return true;
        } catch {
            return false;
        }
    }
}
