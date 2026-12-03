<script setup lang="ts">
import { useI18n } from './i18n';
const { t } = useI18n();
import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLView } from '../../../src/glview';
import type { DemoScene } from './demos/model';
const props = defineProps<{ scene: DemoScene; revision: number; caseId: string }>();
const emit = defineEmits<{ rendered: [revision: number]; error: [message: string] }>();
const host = ref<HTMLDivElement>();
let renderer: THREE.WebGLRenderer | undefined,
    view: GLView,
    camera: THREE.PerspectiveCamera,
    world: THREE.Scene,
    group: THREE.Group,
    controls: OrbitControls,
    observer: ResizeObserver;
let lastCase = '',
    bounds = new THREE.Box3(),
    disposed = false,
    rendering = false;
function render() {
    if (renderer && view && !disposed && !rendering) {
        rendering = true;
        try {
            view.render();
            emit('rendered', props.revision);
        } finally {
            rendering = false;
        }
    }
}
function clear() {
    if (!group) return;
    group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const materials = mesh.material
            ? Array.isArray(mesh.material)
                ? mesh.material
                : [mesh.material]
            : [];
        for (const m of materials) {
            (m as THREE.MeshBasicMaterial).map?.dispose();
            if (m instanceof THREE.ShaderMaterial)
                for (const uniform of Object.values(m.uniforms))
                    if (uniform.value instanceof THREE.Texture) uniform.value.dispose();
            m.dispose();
        }
    });
    group.clear();
}
function fit(view = 'auto') {
    if (!renderer || !group) return;
    bounds.setFromObject(group);
    if (bounds.isEmpty()) bounds.set(new THREE.Vector3(-3, -3, -3), new THREE.Vector3(3, 3, 3));
    const center = bounds.getCenter(new THREE.Vector3()),
        size = Math.max(4, bounds.getSize(new THREE.Vector3()).length());
    controls.target.copy(center);
    const planar = view === 'top' || (view === 'auto' && props.scene.planar);
    camera.up.set(0, 1, 0);
    const direction = (
        planar ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0.85, 0.65, 1.05)
    ).normalize();
    const right = new THREE.Vector3().crossVectors(camera.up, direction).normalize(),
        up = new THREE.Vector3().crossVectors(direction, right).normalize();
    const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    let distance = 4;
    for (let i = 0; i < 8; i++) {
        const offset = new THREE.Vector3(
            i & 1 ? bounds.max.x : bounds.min.x,
            i & 2 ? bounds.max.y : bounds.min.y,
            i & 4 ? bounds.max.z : bounds.min.z,
        ).sub(center);
        distance = Math.max(
            distance,
            offset.dot(direction) +
                1.25 *
                    Math.max(
                        Math.abs(offset.dot(up)) / tangent,
                        Math.abs(offset.dot(right)) / (tangent * camera.aspect),
                    ),
        );
    }
    camera.position.copy(center).addScaledVector(direction, distance);
    camera.near = Math.max(0.0001, size / 10000);
    camera.far = size * 100;
    camera.updateProjectionMatrix();
    controls.update();
    render();
}
function update() {
    if (!renderer) return;
    clear();
    try {
        for (const d of props.scene.drawings) {
            const points = (d.points ?? []).map((p) => new THREE.Vector3(...p));
            const color = d.color ?? '#06b6a2';
            let object: THREE.Object3D | undefined;
            if (d.kind === 'points' && points.length) {
                object = new THREE.Points(
                    new THREE.BufferGeometry().setFromPoints(points),
                    new THREE.PointsMaterial({
                        color,
                        size: d.size ?? 6,
                        sizeAttenuation: false,
                        depthTest: false,
                    }),
                );
                object.renderOrder = 5;
            }
            if (d.kind === 'line' && points.length) {
                const vertices = d.closed ? [...points, points[0]] : points;
                object = new THREE.Line(
                    new THREE.BufferGeometry().setFromPoints(vertices),
                    new THREE.LineBasicMaterial({ color, depthTest: false }),
                );
                object.renderOrder = 4;
            }
            if (d.kind === 'arrow' && points.length > 1) {
                const delta = points[1].clone().sub(points[0]),
                    length = delta.length();
                if (length)
                    object = new THREE.ArrowHelper(
                        delta.normalize(),
                        points[0],
                        length,
                        color,
                        Math.min(0.25, length / 4),
                        Math.min(0.14, length / 8),
                    );
            }
            if (d.kind === 'sphere') {
                object = new THREE.Mesh(
                    new THREE.SphereGeometry(d.radius ?? 1, 40, 24),
                    new THREE.MeshStandardMaterial({
                        color,
                        transparent: true,
                        opacity: d.opacity ?? 0.5,
                        roughness: 0.5,
                    }),
                );
                object.position.set(...(d.center ?? [0, 0, 0]));
            }
            if (d.kind === 'mesh' && points.length) {
                const geo = new THREE.BufferGeometry().setFromPoints(points);
                if (d.indices) geo.setIndex(d.indices);
                geo.computeVertexNormals();
                object = new THREE.Mesh(
                    geo,
                    new THREE.MeshStandardMaterial({
                        color,
                        side: THREE.DoubleSide,
                        transparent: true,
                        opacity: d.opacity ?? 0.7,
                        roughness: 0.6,
                        polygonOffset: true,
                        polygonOffsetFactor: 1,
                        polygonOffsetUnits: 1,
                    }),
                );
                const edges = new THREE.LineSegments(
                    new THREE.WireframeGeometry(geo),
                    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.8 }),
                );
                object.add(edges);
            }
            if (d.kind === 'shader') {
                const uniforms = Object.fromEntries(
                    Object.entries(d.uniforms ?? {}).map(([key, value]) => [key, { value }]),
                );
                object = new THREE.Mesh(
                    new THREE.PlaneGeometry(6, 6),
                    new THREE.ShaderMaterial({
                        uniforms,
                        vertexShader:
                            'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
                        fragmentShader: d.fragment,
                    }),
                );
            }
            if (d.kind === 'image' && d.image) {
                const texture = new THREE.TextureLoader().load(d.image, render, undefined, () =>
                    emit('error', t('Image decoding failed')),
                );
                texture.colorSpace = THREE.SRGBColorSpace;
                object = new THREE.Mesh(
                    new THREE.PlaneGeometry(6, 3),
                    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }),
                );
            }
            if (d.kind === 'object') object = d.object;
            if (object) {
                object.name = d.label ?? d.kind;
                group.add(object);
            }
        }
        if (lastCase !== props.caseId) {
            lastCase = props.caseId;
            fit();
        }
        render();
    } catch (error) {
        emit('error', String(error));
    }
}
onMounted(() => {
    try {
        world = new THREE.Scene();
        world.background = new THREE.Color('#f4f7fc');
        camera = new THREE.PerspectiveCamera(42, 1, 0.01, 1000);
        renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        host.value!.append(renderer.domElement);
        renderer.domElement.setAttribute('aria-label', t('Interactive 3D algorithm canvas'));
        renderer.domElement.setAttribute('role', 'img');
        group = new THREE.Group();
        world.add(group, new THREE.HemisphereLight(0xffffff, 0x64748b, 2.6));
        const light = new THREE.DirectionalLight(0xffffff, 2);
        light.position.set(4, 8, 6);
        world.add(light);
        const grid = new THREE.GridHelper(20, 20, 0xc3cede, 0xe1e7f0);
        grid.rotation.x = Math.PI / 2;
        grid.position.z = -0.015;
        world.add(grid, new THREE.AxesHelper(1.5));
        view = new GLView({
            container: host.value!,
            scene: world,
            camera,
            renderer,
            pixelRatio: Math.min(devicePixelRatio, 2),
            clearColor: '#f4f7fc',
        });
        controls = view._controls;
        controls.enableDamping = false;
        controls.addEventListener('change', render);
        observer = new ResizeObserver(() => {
            if (!host.value || !renderer) return;
            const width = host.value.clientWidth,
                height = host.value.clientHeight;
            renderer.setSize(width, height);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            render();
        });
        observer.observe(host.value!);
        update();
    } catch (error) {
        emit('error', t('WebGL initialization failed: ') + String(error));
    }
});
watch(() => props.revision, update);
onBeforeUnmount(() => {
    disposed = true;
    observer?.disconnect();
    clear();
    world?.traverse((o) => {
        if (o === group) return;
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        if (m.material)
            (Array.isArray(m.material) ? m.material : [m.material]).forEach((v) => v.dispose());
    });
    view?.dispose();
    renderer?.forceContextLoss();
});
defineExpose({ fit });
</script>
<template>
    <div class="scene-shell">
        <div ref="host" class="scene-host" :data-render-revision="revision"></div>
        <div class="camera-buttons">
            <button type="button" @click="fit('top')">{{ t('Top') }}</button><button
                type="button"
                @click="fit('3d')"
            >
                {{ t('3D') }}</button
            ><button type="button" @click="fit()">{{ t('Fit') }}</button>
        </div>
        <span class="scene-tip">{{
            t('Drag to rotate · Scroll to zoom · Right-drag to pan')
        }}</span>
    </div>
</template>
<style scoped>
.scene-shell {
    position: relative;
    border: 1px solid var(--vp-c-divider);
    border-radius: 12px;
    overflow: hidden;
    background: #f4f7fc;
}
.scene-host {
    width: 100%;
    height: 420px;
}
.scene-host :deep(canvas) {
    display: block;
    max-width: 100%;
}
.camera-buttons {
    position: absolute;
    top: 12px;
    right: 12px;
    display: flex;
    gap: 6px;
}
.camera-buttons button {
    background: #fff;
    color: #334155;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 3px 10px;
    font-size: 12px;
}
.scene-tip {
    position: absolute;
    bottom: 8px;
    left: 12px;
    font-size: 11px;
    color: #64748b;
    pointer-events: none;
}
@media (max-width: 600px) {
    .scene-host {
        height: 330px;
    }
}
</style>
