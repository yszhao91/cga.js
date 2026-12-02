import type { TileRequest } from '../provider/TerrainProvider';
import type { GeographicTilingScheme } from './GeographicTilingScheme';
export type ImageResource = ImageBitmap | HTMLImageElement | Blob;
export interface ImageLoaderOptions {
    fetch?: typeof fetch;
    decodeImage?: (blob: Blob, url: string) => ImageResource | Promise<ImageResource>;
}
export abstract class ImageryProvider {
    abstract readonly ready: boolean;
    abstract readonly tilingScheme: GeographicTilingScheme;
    abstract requestImage(
        x: number,
        y: number,
        level: number,
        request?: TileRequest,
    ): Promise<ImageResource>;
    static async loadImage(
        options: ImageLoaderOptions,
        url: string,
        request?: TileRequest,
    ): Promise<ImageResource> {
        const response = await (options.fetch ?? globalThis.fetch)(url, {
            signal: request?.signal,
        });
        if (!response.ok) throw new Error(`Image request failed (${response.status}): ${url}`);
        const blob = await response.blob();
        request?.signal?.throwIfAborted();
        if (options.decodeImage) return options.decodeImage(blob, url);
        if (/\.(?:ktx2?|crn)(?:[?#]|$)/i.test(url))
            throw new TypeError('Compressed imagery requires a decodeImage adapter');
        if (typeof createImageBitmap === 'function') return createImageBitmap(blob);
        if (typeof Image !== 'undefined')
            return new Promise<HTMLImageElement>((resolve, reject) => {
                const image = new Image(),
                    objectURL = URL.createObjectURL(blob);
                const clean = () => {
                    URL.revokeObjectURL(objectURL);
                    request?.signal?.removeEventListener('abort', abort);
                };
                const abort = () => {
                    image.src = '';
                    clean();
                    reject(request?.signal?.reason ?? new Error('Image request aborted'));
                };
                image.onload = () => {
                    clean();
                    resolve(image);
                };
                image.onerror = () => {
                    clean();
                    reject(new Error('Image decoding failed'));
                };
                request?.signal?.addEventListener('abort', abort, { once: true });
                image.src = objectURL;
            });
        return blob;
    }
}
