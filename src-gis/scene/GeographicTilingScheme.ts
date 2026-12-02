import { Rectangle } from '../core/Rectangle';
import type { Cartographic } from '../core/Cartographic';
import { Ellipsoid } from '../math/ellipsoid';

export interface IGeographicTilingScheme {
    ellipsoid?: Ellipsoid;
    rectangle?: Rectangle;
    numberOfLevelZeroTilesX?: number;
    numberOfLevelZeroTilesY?: number;
}
export class GeographicTilingScheme {
    static readonly MAX_VALUE = Object.freeze(
        new Rectangle(-Math.PI, -Math.PI / 2, Math.PI, Math.PI / 2),
    );
    readonly ellipsoid: Ellipsoid;
    readonly rectangle: Rectangle;
    private nx: number;
    private ny: number;
    constructor(options: IGeographicTilingScheme = {}) {
        this.nx = options.numberOfLevelZeroTilesX ?? 2;
        this.ny = options.numberOfLevelZeroTilesY ?? 1;
        if (![this.nx, this.ny].every((v) => Number.isSafeInteger(v) && v > 0))
            throw new RangeError('Tile counts must be positive integers');
        this.ellipsoid = options.ellipsoid ?? Ellipsoid.WGS84;
        this.rectangle =
            options.rectangle?.clone() ??
            new Rectangle(-Math.PI, -Math.PI / 2, Math.PI, Math.PI / 2);
        this.rectangle.validate();
        if (this.rectangle.width <= 0 || this.rectangle.height <= 0)
            throw new RangeError('Tiling rectangle must have positive area');
    }
    private count(n: number, level: number) {
        const count = n * 2 ** level;
        if (!Number.isInteger(level) || level < 0 || !Number.isSafeInteger(count))
            throw new RangeError('Invalid tile level');
        return count;
    }
    getNumberOfXTilesAtLevel(level: number) {
        return this.count(this.nx, level);
    }
    getNumberOfYTilesAtLevel(level: number) {
        return this.count(this.ny, level);
    }
    tileXYToRectangle(x: number, y: number, level: number, result = new Rectangle()) {
        const nx = this.getNumberOfXTilesAtLevel(level),
            ny = this.getNumberOfYTilesAtLevel(level),
            r = this.rectangle;
        if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= nx || y < 0 || y >= ny)
            throw new RangeError('Tile outside scheme');
        const wrap = (lon: number) => (lon > Math.PI ? lon - 2 * Math.PI : lon);
        return Rectangle.fromRadians(
            wrap(r.west + (x * r.width) / nx),
            r.north - ((y + 1) * r.height) / ny,
            wrap(r.west + ((x + 1) * r.width) / nx),
            r.north - (y * r.height) / ny,
            result,
        );
    }
    positionToTileXY(position: Cartographic, level: number) {
        position.validate();
        if (!this.rectangle.contains(position)) return undefined;
        const nx = this.getNumberOfXTilesAtLevel(level),
            ny = this.getNumberOfYTilesAtLevel(level);
        let dx = position.longitude - this.rectangle.west;
        if (dx < 0) dx += 2 * Math.PI;
        return {
            x: Math.min(nx - 1, Math.floor((dx / this.rectangle.width) * nx)),
            y: Math.min(
                ny - 1,
                Math.floor(
                    ((this.rectangle.north - position.latitude) / this.rectangle.height) * ny,
                ),
            ),
        };
    }
}
