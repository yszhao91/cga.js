import type { TerrainProvider } from '../provider/TerrainProvider';
import type { HeightmapTerrainData } from '../core/HeightmapTerrainData';
import type { ImageryLayerCollection, ImageryLayer } from './ImageryLayerCollection';
import { GlobeSurfaceShaderSet } from './GlobeSurfaceShaderSet';
import { type QuadtreeTile, QuadtreeTileLoadState } from './QuadtreeTile';
import type { QuadtreePrimitive } from './quadtree_primitive';
import type { ImageResource } from './ImageryProvider';
import type { IGeometry } from '../../src/render/geometry';
export interface SurfaceTile {
    tile: QuadtreeTile;
    terrain: HeightmapTerrainData;
    mesh: IGeometry;
    imagery: Array<{ layer: ImageryLayer; image: ImageResource }>;
}
export interface IGlobeSurfaceTileProviderOption {
    terrainProvider: TerrainProvider;
    imageryLayers: ImageryLayerCollection;
    surfaceShaderSet?: GlobeSurfaceShaderSet;
}
export class GlobeSurfaceTileProvider {
    quadtree?: QuadtreePrimitive;
    readonly imageryLayers: ImageryLayerCollection;
    readonly surfaceShaderSet: GlobeSurfaceShaderSet;
    private terrain: TerrainProvider;
    private cache = new Map<string, SurfaceTile>();
    private pending = new Map<string, Promise<SurfaceTile>>();
    private controller = new AbortController();
    private revision: number;
    private generation = 0;
    private destroyed = false;
    constructor(options: IGlobeSurfaceTileProviderOption) {
        this.terrain = options.terrainProvider;
        this.imageryLayers = options.imageryLayers;
        this.revision = this.imageryLayers.revision;
        this.surfaceShaderSet = options.surfaceShaderSet ?? new GlobeSurfaceShaderSet();
    }
    get terrainProvider() {
        return this.terrain;
    }
    set terrainProvider(provider: TerrainProvider) {
        if (provider !== this.terrain) {
            this.invalidate();
            this.terrain = provider;
            this.quadtree?.reset();
        }
    }
    get tilingScheme() {
        return this.terrain.tilingScheme;
    }
    get ready() {
        return !this.destroyed && this.terrain.ready;
    }
    get tilesLoaded() {
        return this.pending.size === 0;
    }
    get loadedTiles() {
        return [...this.cache.values()];
    }
    private dispose(data: SurfaceTile) {
        for (const { image } of data.imagery)
            if ('close' in image && typeof image.close === 'function') image.close();
        data.tile.state = QuadtreeTileLoadState.START;
    }
    invalidate() {
        this.generation++;
        this.controller.abort();
        this.controller = new AbortController();
        for (const data of this.cache.values()) this.dispose(data);
        this.cache.clear();
        this.pending.clear();
    }
    loadTile(tile: QuadtreeTile): Promise<SurfaceTile> {
        if (!this.ready) return Promise.reject(new Error('Tile provider is not ready'));
        if (this.revision !== this.imageryLayers.revision) {
            this.invalidate();
            this.revision = this.imageryLayers.revision;
        }
        const cached = this.cache.get(tile.key);
        if (cached) {
            this.cache.delete(tile.key);
            this.cache.set(tile.key, cached);
            tile.state = QuadtreeTileLoadState.DONE;
            return Promise.resolve(cached);
        }
        const pending = this.pending.get(tile.key);
        if (pending) return pending;
        tile.state = QuadtreeTileLoadState.LOADING;
        const generation = this.generation,
            request = { signal: this.controller.signal },
            key = tile.key;
        const promise = (async () => {
            const terrain = await this.terrain.requestTileGeometry(
                tile.x,
                tile.y,
                tile.level,
                request,
            );
            const imagery: Array<{ layer: ImageryLayer; image: ImageResource }> = [];
            try {
                for (const layer of this.imageryLayers)
                    if (layer.show) {
                        const scheme = layer.imageryProvider.tilingScheme,
                            expected = this.tilingScheme;
                        const a = scheme.tileXYToRectangle(tile.x, tile.y, tile.level),
                            b = tile.rectangle;
                        if (
                            a.west !== b.west ||
                            a.east !== b.east ||
                            a.north !== b.north ||
                            a.south !== b.south ||
                            scheme.getNumberOfXTilesAtLevel(tile.level) !==
                                expected.getNumberOfXTilesAtLevel(tile.level)
                        )
                            throw new RangeError('Imagery and terrain tiling schemes must match');
                        imagery.push({
                            layer,
                            image: await layer.imageryProvider.requestImage(
                                tile.x,
                                tile.y,
                                tile.level,
                                request,
                            ),
                        });
                    }
                request.signal.throwIfAborted();
                if (generation !== this.generation) throw new Error('Tile load superseded');
                const data = {
                    tile,
                    terrain,
                    imagery,
                    mesh: terrain.createMesh(tile.rectangle, this.tilingScheme.ellipsoid),
                };
                this.cache.set(key, data);
                tile.state = QuadtreeTileLoadState.DONE;
                return data;
            } catch (error) {
                for (const { image } of imagery)
                    if ('close' in image && typeof image.close === 'function') image.close();
                throw error;
            }
        })()
            .catch((error) => {
                tile.state = QuadtreeTileLoadState.FAILED;
                throw error;
            })
            .finally(() => {
                if (this.pending.get(key) === promise) this.pending.delete(key);
            });
        this.pending.set(key, promise);
        return promise;
    }
    trimCache(limit: number, keep: ReadonlySet<string> = new Set()) {
        if (!Number.isInteger(limit) || limit < 0) throw new RangeError('Invalid cache limit');
        for (const [key, data] of this.cache) {
            if (this.cache.size <= limit) break;
            if (!keep.has(key)) {
                this.dispose(data);
                this.cache.delete(key);
            }
        }
    }
    destroy() {
        if (this.destroyed) return;
        this.destroyed = true;
        this.invalidate();
        this.surfaceShaderSet.destroy();
    }
}
