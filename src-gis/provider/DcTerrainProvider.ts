import { TerrainProvider, type TileRequest } from './TerrainProvider';
import { Ellipsoid } from '../math/ellipsoid';
import { GeographicTilingScheme } from '../scene/GeographicTilingScheme';
import { HeightmapTerrainData, type HeightmapOptions } from '../core/HeightmapTerrainData';
export interface IDcTerrainProviderParamters {
    url: string;
    ellipsoid?: Ellipsoid;
    fetch?: typeof fetch;
    minimumLevel?: number;
    maximumLevel?: number;
}
/** URL template returning JSON { width, height, buffer: number[], heightScale?, heightOffset? }. */
export class DcTerrainProvider extends TerrainProvider {
    readonly ready = true;
    readonly tilingScheme: GeographicTilingScheme;
    private fetcher: typeof fetch;
    constructor(private options: IDcTerrainProviderParamters) {
        super();
        if (!options.url) throw new TypeError('Terrain URL is required');
        this.fetcher = options.fetch ?? globalThis.fetch;
        this.tilingScheme = new GeographicTilingScheme({
            ellipsoid: options.ellipsoid ?? Ellipsoid.WGS84,
        });
    }
    override getTileDataAvailable(x: number, y: number, level: number) {
        return (
            super.getTileDataAvailable(x, y, level) &&
            level >= (this.options.minimumLevel ?? 0) &&
            level <= (this.options.maximumLevel ?? 30)
        );
    }
    async requestTileGeometry(x: number, y: number, level: number, request?: TileRequest) {
        if (!this.getTileDataAvailable(x, y, level))
            throw new RangeError('Terrain tile unavailable');
        const url = this.options.url.replace(/\{([xyz])\}/g, (_, key: string) =>
            String(key === 'x' ? x : key === 'y' ? y : level),
        );
        const response = await this.fetcher(url, { signal: request?.signal });
        if (!response.ok) throw new Error(`Terrain request failed (${response.status}): ${url}`);
        return new HeightmapTerrainData((await response.json()) as HeightmapOptions);
    }
}
