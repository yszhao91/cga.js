import {
    WebGLRenderer,
    Scene,
    PerspectiveCamera,
    Object3D,
    Vector2,
    Vector3,
    Raycaster,
    PMREMGenerator,
    Texture,
    CubeTexture,
    Color,
    BoxHelper,
    DirectionalLight,
    AmbientLight,
    SRGBColorSpace,
    type ColorRepresentation,
    type WebGLRenderTarget,
    type Intersection,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { Pass } from 'three/addons/postprocessing/Pass.js';
import { EventHandler } from './render/eventhandler';
export interface GLViewOptions {
    container?: HTMLElement;
    scene?: Scene;
    camera?: PerspectiveCamera;
    renderer?: WebGLRenderer;
    clearColor?: ColorRepresentation;
    enablePostProcessing?: boolean;
    _enablePostProcessing?: boolean;
    pixelRatio?: number;
}
export class GLView extends EventHandler {
    readonly renderer: WebGLRenderer;
    readonly container: HTMLElement;
    readonly effectComposer: EffectComposer;
    readonly _controls: OrbitControls;
    readonly _transfromControl: TransformControls;
    private _scene: Scene;
    private _camera: PerspectiveCamera;
    private _modelScene = new Object3D();
    private _helperScene = new Object3D();
    private outputPass = new OutputPass();
    private renderPass: RenderPass;
    private observer: ResizeObserver;
    private abort = new AbortController();
    private pmrem: PMREMGenerator;
    private environment?: WebGLRenderTarget;
    private selected = new Map<Object3D, BoxHelper>();
    private disposed = false;
    private postProcessing = false;
    readonly updates = new Set<(time: number) => void>();
    allowSelected = true;
    private pointer = new Vector2();
    constructor(settings: GLViewOptions = {}) {
        super();
        if (typeof document === 'undefined') throw new Error('GLView requires a browser document');
        this.container = settings.container ?? document.body;
        this.renderer = settings.renderer ?? new WebGLRenderer({ antialias: true });
        this.renderer.outputColorSpace = SRGBColorSpace;
        this.renderer.setPixelRatio(settings.pixelRatio ?? Math.min(devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);
        this._scene = settings.scene ?? new Scene();
        this._camera = settings.camera ?? new PerspectiveCamera(45, 1, 0.1, 20000);
        if (!settings.camera) this._camera.position.set(16, 4, 30);
        this._scene.add(this._modelScene, this._helperScene);
        this.clearColor = settings.clearColor ?? 0xaaeeff;
        this._controls = new OrbitControls(this._camera, this.domElement);
        this._transfromControl = new TransformControls(this._camera, this.domElement);
        this._helperScene.add(this._transfromControl.getHelper());
        this._transfromControl.addEventListener(
            'dragging-changed',
            (event) => (this._controls.enabled = !event.value),
        );
        const light = new DirectionalLight(0xffffff, 3);
        light.position.set(1, 1, 1);
        this._helperScene.add(light, new AmbientLight(0xffffff, 0.5));
        this.effectComposer = new EffectComposer(this.renderer);
        this.renderPass = new RenderPass(this.scene, this.camera);
        this.effectComposer.addPass(this.renderPass);
        this.effectComposer.addPass(this.outputPass);
        this.postProcessing =
            settings.enablePostProcessing ?? settings._enablePostProcessing ?? false;
        this.pmrem = new PMREMGenerator(this.renderer);
        this.observer = new ResizeObserver(() => this.onResize());
        this.observer.observe(this.container);
        this.domElement.addEventListener('pointerdown', (event) => this.onMousedown(event), {
            signal: this.abort.signal,
        });
        this.onResize();
    }
    get scene() {
        return this._scene;
    }
    set scene(value: Scene) {
        this._scene.remove(this._modelScene, this._helperScene);
        this._scene = value;
        value.add(this._modelScene, this._helperScene);
        this.renderPass.scene = value;
    }
    get camera() {
        return this._camera;
    }
    set camera(value: PerspectiveCamera) {
        this._camera = value;
        this._controls.object = value;
        this._transfromControl.camera = value;
        this.renderPass.camera = value;
        this.onResize();
    }
    get modelScene() {
        return this._modelScene;
    }
    set modelScene(value: Object3D) {
        this._scene.remove(this._modelScene);
        this._modelScene = value;
        this._scene.add(value);
    }
    get helperScene() {
        return this._helperScene;
    }
    set helperScene(value: Object3D) {
        this._scene.remove(this._helperScene);
        this._helperScene = value;
        this._scene.add(value);
        value.add(this._transfromControl.getHelper());
    }
    get domElement() {
        return this.renderer.domElement;
    }
    get width() {
        return this.domElement.clientWidth;
    }
    get height() {
        return this.domElement.clientHeight;
    }
    set clearColor(value: ColorRepresentation) {
        this.renderer.setClearColor(new Color(value));
    }
    set toneExposure(value: number) {
        this.renderer.toneMappingExposure = value;
    }
    get enablePostProcessing() {
        return this.postProcessing;
    }
    set enablePostProcessing(value: boolean) {
        this.postProcessing = value;
    }
    get selecteds() {
        return [...this.selected.keys()];
    }
    setTransformMode(mode: 'translate' | 'rotate' | 'scale') {
        this._transfromControl.setMode(mode);
    }
    setTransfromMode(mode: 'translate' | 'rotate' | 'scale') {
        this.setTransformMode(mode);
    }
    attach(model: Object3D) {
        this._transfromControl.attach(model);
    }
    detach(_model?: Object3D) {
        this._transfromControl.detach();
        this._controls.enabled = true;
    }
    pmrenvMap(texture: Texture | Scene, type = 1) {
        let target: WebGLRenderTarget;
        if (type === 0 && texture instanceof Scene) target = this.pmrem.fromScene(texture);
        else if (type === 2 && texture instanceof CubeTexture)
            target = this.pmrem.fromCubemap(texture);
        else if (texture instanceof Texture) target = this.pmrem.fromEquirectangular(texture);
        else throw new TypeError('Invalid PMREM source');
        this.environment?.dispose();
        this.environment = target;
        this.scene.environment = target.texture;
        return target.texture;
    }
    addPass(pass: Pass) {
        this.effectComposer.insertPass(pass, this.effectComposer.passes.length - 1);
        return pass;
    }
    addPassEx(name: string, params = { threshold: 0.01, strength: 0.1, radius: 0.4 }) {
        if (name !== 'Bloom') throw new RangeError('Unknown postprocessing pass');
        const pass = new UnrealBloomPass(
            new Vector2(this.width, this.height),
            params.strength,
            params.radius,
            params.threshold,
        );
        return this.addPass(pass);
    }
    add(...objects: Object3D[]) {
        this.modelScene.add(...objects);
        return this;
    }
    remove(...objects: Object3D[]) {
        this.unselect(objects);
        this.modelScene.remove(...objects);
        return this;
    }
    size(width: number, height: number) {
        if (![width, height].every((v) => Number.isFinite(v) && v > 0))
            throw new RangeError('Viewport size must be positive');
        this.renderer.setSize(width, height);
        this._camera.aspect = width / height;
        this._camera.updateProjectionMatrix();
        this.effectComposer.setSize(width, height);
    }
    onResize() {
        this.size(
            Math.max(1, this.container.clientWidth),
            Math.max(1, this.container.clientHeight),
        );
    }
    addUpdates(...callbacks: Array<(time: number) => void>) {
        callbacks.forEach((callback) => this.updates.add(callback));
    }
    removeUpdates(...callbacks: Array<(time: number) => void>) {
        callbacks.forEach((callback) => this.updates.delete(callback));
    }
    onMousedown(event: MouseEvent) {
        if (event.button !== 0 || !this.allowSelected || this._transfromControl.dragging) return;
        this.pointer.set(event.clientX, event.clientY);
        this.selectMD(event.ctrlKey || event.metaKey);
    }
    project(point: Vector3) {
        return point.clone().project(this.camera);
    }
    unproject(point: Vector3) {
        return point.clone().unproject(this.camera);
    }
    getScreenPosition(point: Vector3) {
        const p = this.project(point),
            rect = this.domElement.getBoundingClientRect();
        return new Vector3(
            rect.left + ((p.x + 1) * rect.width) / 2,
            rect.top + ((1 - p.y) * rect.height) / 2,
            p.z,
        );
    }
    getSelect(point: Vector2, isMousePos?: boolean, first?: true): Intersection | undefined;
    getSelect(point: Vector2, isMousePos: boolean, first: false): Intersection[];
    getSelect(
        point: Vector2,
        isMousePos = true,
        first = true,
    ): Intersection | Intersection[] | undefined {
        const rect = this.domElement.getBoundingClientRect(),
            ndc = isMousePos
                ? new Vector2(
                      ((point.x - rect.left) / rect.width) * 2 - 1,
                      (-(point.y - rect.top) / rect.height) * 2 + 1,
                  )
                : point;
        const ray = new Raycaster();
        this.scene.updateMatrixWorld(true);
        ray.setFromCamera(ndc, this.camera);
        const hits = ray.intersectObjects(this.modelScene.children, true).filter((hit) => {
            let obj: Object3D | null = hit.object;
            while (obj) {
                if (!obj.visible) return false;
                obj = obj.parent;
            }
            return true;
        });
        return first ? hits[0] : hits;
    }
    selectMD(multiple = false) {
        const hit = this.getSelect(this.pointer);
        this.selectModels(hit ? [hit.object] : [], multiple);
        return this.selecteds;
    }
    selectModels(models: readonly Object3D[], multiple = false) {
        if (!multiple) this.unselect();
        this.select(models);
    }
    select(models: readonly Object3D[] = []) {
        if (!this.allowSelected) return;
        for (const model of models)
            if (!this.selected.has(model)) {
                const helper = new BoxHelper(model, 0xaa3366);
                this.selected.set(model, helper);
                this.helperScene.add(helper);
            }
        this.fire('selectionChanged', this.selecteds);
    }
    unselect(models: readonly Object3D[] = this.selecteds) {
        for (const model of models) {
            const helper = this.selected.get(model);
            if (helper) {
                helper.removeFromParent();
                helper.dispose();
                this.selected.delete(model);
            }
        }
        this.fire('selectionChanged', this.selecteds);
    }
    inRendererArea(point: Vector3) {
        const p = this.project(point);
        return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && Math.abs(p.z) <= 1;
    }
    render() {
        if (this.disposed) return;
        this._controls.update();
        this.selected.forEach((helper) => helper.update());
        if (this.postProcessing) this.effectComposer.render();
        else this.renderer.render(this.scene, this.camera);
    }
    run() {
        if (this.disposed) throw new Error('GLView has been disposed');
        this.renderer.setAnimationLoop((time) => {
            this.updates.forEach((callback) => callback(time));
            this.render();
        });
    }
    stop() {
        this.renderer.setAnimationLoop(null);
    }
    hide(object: Object3D) {
        object.visible = false;
    }
    hideOther(object: Object3D) {
        this.modelScene.traverse((node) => (node.visible = false));
        object.traverse((node) => (node.visible = true));
        for (let node: Object3D | null = object; node; node = node.parent) node.visible = true;
    }
    showAll() {
        this.modelScene.traverse((node) => (node.visible = true));
    }
    dispose() {
        if (this.disposed) return;
        this.stop();
        this.abort.abort();
        this.observer.disconnect();
        this.unselect();
        this.updates.clear();
        this._controls.dispose();
        this._transfromControl.dispose();
        this.effectComposer.passes.forEach((pass) => pass.dispose());
        this.effectComposer.dispose();
        this.environment?.dispose();
        this.pmrem.dispose();
        this.renderer.dispose();
        this.domElement.remove();
        this.removeAllListeners();
        this.disposed = true;
    }
}
