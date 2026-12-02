import { ImageryProvider, type ImageLoaderOptions } from './ImageryProvider';
import { GeographicTilingScheme } from './GeographicTilingScheme';
import type { TileRequest } from '../provider/TerrainProvider';
export interface UrlTemplateOptions extends ImageLoaderOptions {
    url: string;
    tilingScheme?: GeographicTilingScheme;
    tileWidth?: number;
    tileHeight?: number;
    minimumLevel?: number;
    maximumLevel?: number;
    subdomains?: readonly string[];
}
export class UrlTemplateImageryProvider extends ImageryProvider {
    readonly ready = true;
    readonly tilingScheme: GeographicTilingScheme;
    readonly tileWidth: number;
    readonly tileHeight: number;
    constructor(public readonly options: UrlTemplateOptions) {
        super();
        if (!options?.url) throw new TypeError('Imagery URL is required');
        this.tilingScheme = options.tilingScheme ?? new GeographicTilingScheme();
        this.tileWidth = options.tileWidth ?? 256;
        this.tileHeight = options.tileHeight ?? 256;
        if (![this.tileWidth, this.tileHeight].every((v) => Number.isSafeInteger(v) && v > 0))
            throw new RangeError('Invalid image size');
    }
    get rectangle() {
        return this.tilingScheme.rectangle;
    }
    buildImageUrl(x: number, y: number, level: number) {
        this.tilingScheme.tileXYToRectangle(x, y, level);
        if (level < (this.options.minimumLevel ?? 0) || level > (this.options.maximumLevel ?? 30))
            throw new RangeError('Imagery level unavailable');
        const domains = this.options.subdomains ?? ['a', 'b', 'c'];
        const tags: Record<string, string | number> = {
            x,
            y,
            z: level,
            reverseY: this.tilingScheme.getNumberOfYTilesAtLevel(level) - y - 1,
            s: domains[(x + y + level) % domains.length] ?? '',
            width: this.tileWidth,
            height: this.tileHeight,
        };
        return this.options.url.replace(/\{([^}]+)\}/g, (_, key: string) => {
            if (!(key in tags)) throw new TypeError(`Unknown imagery template tag: ${key}`);
            return String(tags[key]);
        });
    }
    requestImage(x: number, y: number, level: number, request?: TileRequest) {
        return ImageryProvider.loadImage(this.options, this.buildImageUrl(x, y, level), request);
    }
}
