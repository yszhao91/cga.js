import { EventHandler } from '../../src/render/eventhandler';
import { Vec3 } from '../../src/math/Vec3';
import type { Ray } from '../../src/struct/3d/Ray';
import { Ellipsoid } from '../math/ellipsoid';
import type { Cartographic } from '../core/Cartographic';
import { EllipsoidTerrainProvider } from '../core/EllipsoidTerrainProvider';
import type { TerrainProvider } from '../provider/TerrainProvider';
import { ImageryLayerCollection } from './ImageryLayerCollection';
import { GlobeSurfaceShaderSet } from './GlobeSurfaceShaderSet';
import { GlobeSurfaceTileProvider } from './GlobeSurfaceTileProvider';
import { QuadtreePrimitive, type TileFrameState } from './quadtree_primitive';
export class Globe extends EventHandler<{ terrainProviderChanged: TerrainProvider }> {
    readonly imageLayers = new ImageryLayerCollection();
    readonly _surfaceShaderSet = new GlobeSurfaceShaderSet();
    readonly _surface: QuadtreePrimitive;
    constructor(public readonly ellipsoid: Ellipsoid = Ellipsoid.WGS84) {
        super();
        this._surface = new QuadtreePrimitive({
            tileProvider: new GlobeSurfaceTileProvider({
                terrainProvider: new EllipsoidTerrainProvider({ ellipsoid }),
                imageryLayers: this.imageLayers,
                surfaceShaderSet: this._surfaceShaderSet,
            }),
        });
    }
    get imageryLayers() {
        return this.imageLayers;
    }
    get terrainProvider() {
        return this._surface.tileProvider.terrainProvider;
    }
    set terrainProvider(value: TerrainProvider) {
        if (value !== this.terrainProvider) {
            const e = value.tilingScheme.ellipsoid;
            if (e.x !== this.ellipsoid.x || e.y !== this.ellipsoid.y || e.z !== this.ellipsoid.z)
                throw new RangeError('Terrain must use the globe ellipsoid');
            this._surface.tileProvider.terrainProvider = value;
            this.fire('terrainProviderChanged', value);
        }
    }
    get tileCacheSize() {
        return this._surface.tileCacheSize;
    }
    set tileCacheSize(value: number) {
        if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Invalid cache size');
        this._surface.tileCacheSize = value;
    }
    get tilesLoaded() {
        return this._surface.tilesLoaded;
    }
    update(frameState: TileFrameState = {}) {
        return this._surface.update(frameState);
    }
    getHeight(cartographic: Cartographic): number | undefined {
        cartographic.validate();
        const tiles = this._surface.tileProvider.loadedTiles.sort(
            (a, b) => b.tile.level - a.tile.level,
        );
        for (const data of tiles) {
            const height = data.terrain.interpolateHeight(
                data.tile.rectangle,
                cartographic.longitude,
                cartographic.latitude,
            );
            if (height !== undefined) return height;
        }
        return this.terrainProvider instanceof EllipsoidTerrainProvider ? 0 : undefined;
    }
    /** Ray intersection with the reference ellipsoid (terrain sampling is getHeight). */
    pick(ray: Ray, _scene?: unknown, result = new Vec3()): Vec3 | undefined {
        const e = this.ellipsoid,
            o = ray.origin.clone().divide(e.radii),
            d = ray.direction.clone().divide(e.radii),
            a = d.dot(d),
            b = 2 * o.dot(d),
            c = o.dot(o) - 1,
            disc = b * b - 4 * a * c;
        if (a === 0 || disc < 0) return undefined;
        const root = Math.sqrt(disc),
            q = -0.5 * (b + (b >= 0 ? root : -root)),
            t0 = q / a,
            t1 = q === 0 ? 0 : c / q,
            t = Math.min(...[t0, t1].filter((t) => t >= 0));
        return Number.isFinite(t)
            ? result.copy(ray.direction).multiplyScalar(t).add(ray.origin)
            : undefined;
    }
    destroy() {
        this._surface.destroy();
        this.imageLayers.removeAll();
        this.removeAllListeners();
    }
}
