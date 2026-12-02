import type { GlobeSurfaceTileProvider, SurfaceTile } from './GlobeSurfaceTileProvider';
import { QuadtreeTile } from './QuadtreeTile';
export interface IQuadtreePrimitiveOption {
    tileProvider: GlobeSurfaceTileProvider;
}
export interface TileFrameState {
    maximumConcurrentLoads?: number;
    maximumLevel?: number;
    maximumTiles?: number;
    isVisible?: (tile: QuadtreeTile) => boolean;
    shouldRefine?: (tile: QuadtreeTile) => boolean;
    renderTile?: (tile: SurfaceTile) => void;
}
export class QuadtreePrimitive {
    private roots: QuadtreeTile[] = [];
    private selected: QuadtreeTile[] = [];
    tileCacheSize = 100;
    private activeUpdates = 0;
    get tilesLoaded() {
        return this.activeUpdates === 0 && this.tileProvider.tilesLoaded;
    }
    readonly tileProvider: GlobeSurfaceTileProvider;
    constructor(options: IQuadtreePrimitiveOption) {
        this.tileProvider = options.tileProvider;
        if (!this.tileProvider || this.tileProvider.quadtree)
            throw new TypeError('Tile provider must belong to exactly one quadtree');
        this.tileProvider.quadtree = this;
    }
    get tilesToRender() {
        return [...this.selected];
    }
    reset() {
        this.roots = [];
        this.selected = [];
    }
    selectTilesForRendering(frameState: TileFrameState = {}) {
        const max = frameState.maximumLevel ?? 0,
            budget = frameState.maximumTiles ?? 4096;
        if (
            !Number.isSafeInteger(max) ||
            max < 0 ||
            max > 30 ||
            !Number.isSafeInteger(budget) ||
            budget < 1
        )
            throw new RangeError('Invalid quadtree selection limits');
        if (!this.roots.length)
            this.roots = QuadtreeTile.createLevelZeroTiles(this.tileProvider.tilingScheme);
        const selected: QuadtreeTile[] = [],
            queue = [...this.roots];
        while (queue.length) {
            const tile = queue.shift()!;
            if (frameState.isVisible && !frameState.isVisible(tile)) continue;
            if (
                tile.level < max &&
                (frameState.shouldRefine?.(tile) ?? true) &&
                selected.length + queue.length + 4 <= budget
            )
                queue.push(...tile.children);
            else selected.push(tile);
        }
        if (selected.length > budget)
            throw new RangeError('Tile budget cannot contain visible roots');
        this.selected = selected;
        return [...selected];
    }
    async update(frameState: TileFrameState = {}) {
        const tiles = this.selectTilesForRendering(frameState);
        const concurrency = frameState.maximumConcurrentLoads ?? 8;
        if (!Number.isSafeInteger(concurrency) || concurrency < 1)
            throw new RangeError('Concurrent loads must be a positive integer');
        const results: PromiseSettledResult<SurfaceTile>[] = new Array(tiles.length);
        let cursor = 0;
        this.activeUpdates++;
        try {
            await Promise.all(
                Array.from({ length: Math.min(concurrency, tiles.length) }, async () => {
                    while (cursor < tiles.length) {
                        const index = cursor++;
                        try {
                            results[index] = {
                                status: 'fulfilled',
                                value: await this.tileProvider.loadTile(tiles[index]),
                            };
                        } catch (reason) {
                            results[index] = { status: 'rejected', reason };
                        }
                    }
                }),
            );
            const data: SurfaceTile[] = [],
                errors: unknown[] = [];
            for (const result of results)
                if (result.status === 'fulfilled') {
                    data.push(result.value);
                    frameState.renderTile?.(result.value);
                } else errors.push(result.reason);
            this.tileProvider.trimCache(this.tileCacheSize, new Set(tiles.map((tile) => tile.key)));
            if (errors.length)
                throw new AggregateError(errors, 'One or more surface tiles failed to load');
            return data;
        } finally {
            this.activeUpdates--;
        }
    }
    destroy() {
        this.reset();
        this.tileProvider.destroy();
        this.tileProvider.quadtree = undefined;
    }
}
