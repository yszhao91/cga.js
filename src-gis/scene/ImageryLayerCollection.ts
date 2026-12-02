import { EventHandler } from '../../src/render/eventhandler';
import type { ImageryProvider } from './ImageryProvider';
export class ImageryLayer {
    show = true;
    alpha = 1;
    layerIndex = -1;
    constructor(public imageryProvider: ImageryProvider) {}
    destroy() {
        this.layerIndex = -1;
    }
}
export interface LayerEvent {
    layer: ImageryLayer;
    index: number;
    previousIndex?: number;
}
interface LayerEvents {
    layerAdded: LayerEvent;
    layerRemoved: LayerEvent;
    layerMoved: LayerEvent;
    layerShownOrHidden: LayerEvent;
}
export class ImageryLayerCollection extends EventHandler<LayerEvents> {
    static readonly EventType = {
        layerAdded: 'layerAdded',
        layerRemoved: 'layerRemoved',
        layerMoved: 'layerMoved',
        layerShownOrHidden: 'layerShownOrHidden',
    } as const;
    private layers: ImageryLayer[] = [];
    revision = 0;
    get length() {
        return this.layers.length;
    }
    get(index: number) {
        return this.layers[index];
    }
    [Symbol.iterator]() {
        return this.layers[Symbol.iterator]();
    }
    add(layer: ImageryLayer, index = this.length) {
        if (this.contains(layer)) throw new RangeError('Layer already belongs to collection');
        if (!Number.isInteger(index) || index < 0 || index > this.length)
            throw new RangeError('Invalid layer index');
        this.layers.splice(index, 0, layer);
        this._update();
        this.fire('layerAdded', { layer, index });
        return layer;
    }
    addImageryProvider(provider: ImageryProvider, index?: number) {
        return this.add(new ImageryLayer(provider), index);
    }
    remove(layer: ImageryLayer, destroy = true) {
        const index = this.indexOf(layer);
        if (index < 0) return false;
        this.layers.splice(index, 1);
        layer.layerIndex = -1;
        this._update();
        this.fire('layerRemoved', { layer, index });
        if (destroy) layer.destroy();
        return true;
    }
    removeAll(destroy = true) {
        for (const layer of [...this.layers]) this.remove(layer, destroy);
    }
    contains(layer: ImageryLayer) {
        return this.indexOf(layer) >= 0;
    }
    indexOf(layer: ImageryLayer) {
        return this.layers.indexOf(layer);
    }
    move(layer: ImageryLayer, index: number) {
        const previousIndex = this.indexOf(layer);
        if (previousIndex < 0 || !Number.isInteger(index) || index < 0 || index >= this.length)
            throw new RangeError('Invalid layer move');
        this.layers.splice(previousIndex, 1);
        this.layers.splice(index, 0, layer);
        this._update();
        this.fire('layerMoved', { layer, index, previousIndex });
    }
    raise(layer: ImageryLayer) {
        this.move(layer, Math.min(this.length - 1, this.indexOf(layer) + 1));
    }
    lower(layer: ImageryLayer) {
        this.move(layer, Math.max(0, this.indexOf(layer) - 1));
    }
    show(layer: ImageryLayer, value: boolean) {
        const index = this.indexOf(layer);
        if (index < 0) throw new RangeError('Layer is not in collection');
        if (layer.show !== value) {
            layer.show = value;
            this.revision++;
            this.fire('layerShownOrHidden', { layer, index });
        }
    }
    _update() {
        this.layers.forEach((layer, index) => (layer.layerIndex = index));
        this.revision++;
    }
}
