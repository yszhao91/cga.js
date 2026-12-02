import { ImageryProvider } from './ImageryProvider';
import { UrlTemplateImageryProvider, type UrlTemplateOptions } from './UrlTemplateImageryProvider';
import type { TileRequest } from '../provider/TerrainProvider';
export class DcImageryProvider extends ImageryProvider {
    private provider: ImageryProvider;
    constructor(options: UrlTemplateOptions | ImageryProvider) {
        super();
        this.provider =
            options instanceof ImageryProvider ? options : new UrlTemplateImageryProvider(options);
    }
    get ready() {
        return this.provider.ready;
    }
    get tilingScheme() {
        return this.provider.tilingScheme;
    }
    requestImage(x: number, y: number, level: number, request?: TileRequest) {
        return this.provider.requestImage(x, y, level, request);
    }
}
