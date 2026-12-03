<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import SceneView from './SceneView.vue';
import { useI18n } from './i18n';
import { useRoute } from 'vitepress';
const { t } = useI18n();
const route = useRoute();
import { demos, categories } from './demos/catalog';
import { defaults, serializable, type DemoScene, type Parameters } from './demos/model';
import { execute, exampleCode, releaseUnusedState } from './demos/runtime';
import { demoHash, readDemoState } from './demos/state';
const props = withDefaults(
    defineProps<{ initial?: string; geo0?: string; geo1?: string; compact?: boolean }>(),
    { initial: 'geometry-distance' },
);
const id = ref(props.initial),
    search = ref(''),
    category = ref('All'),
    parameters = ref<Parameters>({});
const definition = computed(() => demos.find((d) => d.id === id.value) ?? demos[0]);
const filtered = computed(() =>
    demos.filter(
        (d) =>
            (category.value === 'All' || d.category === category.value) &&
            [d.title, t(d.title), d.category, t(d.category), ...d.apis]
                .join(' ')
                .toLowerCase()
                .includes(search.value.toLowerCase()),
    ),
);
const scene = shallowRef<DemoScene>({ drawings: [] }),
    result = ref(''),
    metrics = ref<Record<string, unknown>>({}),
    error = ref(''),
    busy = ref(false),
    revision = ref(0),
    rendered = ref(0),
    copied = ref(false);
const notice = ref(''),
    shareUrl = ref('');
const code = computed(() => exampleCode(definition.value, parameters.value));
const labels = computed(() =>
    [
        ...new Map(
            scene.value.drawings
                .filter((d) => d.label)
                .map((d) => [(d.color ?? '') + d.label, { label: d.label, color: d.color }]),
        ).values(),
    ].slice(0, 10),
);
let ticket = 0,
    timer: ReturnType<typeof setInterval> | undefined,
    mounted = false;
function reset() {
    parameters.value = {
        ...defaults(definition.value),
        ...(props.geo0 ? { a: props.geo0 } : {}),
        ...(props.geo1 ? { b: props.geo1 } : {}),
    };
}
async function run() {
    const current = ++ticket;
    busy.value = true;
    error.value = '';
    try {
        const state = await execute(definition.value, { ...parameters.value });
        if (current !== ticket) {
            releaseUnusedState(state);
            return;
        }
        const next = definition.value.scene(state, parameters.value);
        for (const d of next.drawings)
            for (const p of d.points ?? [])
                if (!p.every(Number.isFinite)) throw new Error('绘制坐标包含非有限值');
        scene.value = next;
        result.value = JSON.stringify(serializable(state.result), null, 2);
        metrics.value = serializable(definition.value.metrics?.(state) ?? {}) as Record<
            string,
            unknown
        >;
        revision.value++;
        if (!props.compact) {
            const hash = demoHash(definition.value.id, parameters.value);
            history.replaceState(null, '', hash);
            route.hash = hash;
        }
    } catch (e) {
        if (current === ticket) {
            error.value = String(e);
            scene.value = { drawings: [] };
            result.value = '';
        }
    } finally {
        if (current === ticket) busy.value = false;
    }
}
function choose() {
    stop();
    notice.value = '';
    shareUrl.value = '';
    reset();
}
function fromHash() {
    if (props.compact) return;
    const state = readDemoState(location.hash, demos);
    if (!state) return;
    stop();
    search.value = '';
    category.value = 'All';
    id.value = state.definition.id;
    parameters.value = state.parameters;
    notice.value = state.invalid ? '部分链接参数无效，已使用对应默认值。' : '';
}
function stop() {
    if (timer) clearInterval(timer);
    timer = undefined;
    playing.value = false;
}
const playing = ref(false);
function animate() {
    if (timer) {
        stop();
        playing.value = false;
        return;
    }
    const control = definition.value.controls.find((c) => !c.options);
    if (!control) return;
    playing.value = true;
    timer = setInterval(() => {
        const value = Number(parameters.value[control.key]),
            step = Math.max(control.step ?? 0.1, (control.max! - control.min!) / 80),
            next =
                control.min! +
                Math.round((value + step - control.min!) / (control.step ?? 0.1)) *
                    (control.step ?? 0.1);
        parameters.value = {
            ...parameters.value,
            [control.key]: next > control.max! ? control.min! : Number(next.toFixed(4)),
        };
    }, 140);
}
async function copy() {
    try {
        await navigator.clipboard.writeText(code.value);
        copied.value = true;
        setTimeout(() => (copied.value = false), 1800);
    } catch {
        notice.value = '浏览器未允许剪贴板访问，请直接选中下方代码复制。';
    }
}
async function share() {
    const url = new URL(location.href);
    url.hash = demoHash(definition.value.id, parameters.value);
    shareUrl.value = url.href;
    try {
        await navigator.clipboard.writeText(url.href);
        notice.value = t('Copied a link with the current parameters.');
    } catch {
        notice.value = t('Select the link below to copy it.');
    }
}
watch(filtered, (list) => {
    if (list.length && !list.some((d) => d.id === id.value)) {
        id.value = list[0].id;
        choose();
    }
});
watch(
    parameters,
    () => {
        if (mounted) void run();
    },
    { deep: true },
);
onMounted(() => {
    mounted = true;
    reset();
    fromHash();
    window.addEventListener('hashchange', fromHash);
    window.addEventListener('popstate', fromHash);
});
onBeforeUnmount(() => {
    mounted = false;
    ticket++;
    stop();
    window.removeEventListener('hashchange', fromHash);
    window.removeEventListener('popstate', fromHash);
});
defineExpose({ run });
</script>
<template>
    <section
        class="algorithm-playground"
        :data-case="definition.id"
        :data-revision="revision"
        :data-rendered="rendered"
        :data-busy="busy"
        :data-error="error"
        :data-visual-invariant="definition.visualInvariant ?? ''"
    >
        <div v-if="!compact" class="gallery-filter">
            <label
                >{{ t('Search algorithms')
                }}<input
                    v-model="search"
                    type="search"
                    :placeholder="t('Name, API or module')" /></label
            ><label
                >{{ t('Category')
                }}<select v-model="category">
                    <option value="All">{{ t('All') }}</option>
                    <option v-for="item in categories" :key="item">{{ t(item) }}</option>
                </select></label
            ><span>{{ filtered.length }} / {{ demos.length }} {{ t('examples') }}</span>
        </div>
        <p v-if="!compact && !filtered.length" class="empty-filter">
            {{ t('No matching examples.')
            }}<button
                type="button"
                @click="
                    search = '';
                    category = 'All';
                "
            >
                {{ t('Clear filters') }}
            </button>
        </p>
        <label v-if="!compact && filtered.length" class="case-picker"
            >{{ t('Choose an example')
            }}<select v-model="id" data-testid="case-select" @change="choose">
                <optgroup v-for="group in categories" :key="group" :label="t(group)">
                    <option
                        v-for="demo in filtered.filter((d) => d.category === group)"
                        :key="demo.id"
                        :value="demo.id"
                    >
                        {{ t(demo.title) }}
                    </option>
                </optgroup>
            </select></label
        >
        <div class="demo-stage">
            <h3 class="demo-title">{{ t(definition.title) }}</h3>
            <p class="demo-description">{{ t(definition.description) }}</p>
            <div class="parameter-grid">
                <label v-for="control in definition.controls" :key="control.key" class="parameter"
                    ><span>{{ t(control.label) }}</span
                    ><select
                        v-if="control.options"
                        v-model="parameters[control.key]"
                        :data-control="control.key"
                    >
                        <option
                            v-for="option in control.options"
                            :key="option.value"
                            :value="option.value"
                        >
                            {{ t(option.label) }}
                        </option></select
                    ><template v-else
                        ><input
                            v-model.number="parameters[control.key]"
                            type="range"
                            :min="control.min"
                            :max="control.max"
                            :step="control.step"
                            :data-control="control.key" /><input
                            v-model.number="parameters[control.key]"
                            class="number-input"
                            type="number"
                            :aria-label="t(control.label)"
                            :min="control.min"
                            :max="control.max"
                            :step="control.step"
                            @change="
                                parameters[control.key] = Math.min(
                                    control.max!,
                                    Math.max(control.min!, Number(parameters[control.key])),
                                )
                            " /></template
                ></label>
            </div>
            <div class="demo-actions">
                <button
                    type="button"
                    data-testid="reset"
                    @click="
                        stop();
                        playing = false;
                        reset();
                    "
                >
                    {{ t('Reset') }}</button><button type="button" @click="animate">
                    {{ playing ? t('Stop') : t('Animate') }}</button
                ><button v-if="!compact" type="button" data-testid="share" @click="share">
                    {{ t('Share parameters') }}</button
                ><span aria-live="polite">{{
                    busy ? t('Computing…') : error ? t('Failed') : t('Ready')
                }}</span>
            </div>
            <p v-if="notice" role="status" class="demo-notice">{{ notice }}</p>
            <input
                v-if="shareUrl"
                class="share-url"
                data-testid="share-url"
                :value="shareUrl"
                readonly
                :aria-label="t('Parameter link')"
                @focus="($event.target as HTMLInputElement).select()"
            />
            <p v-if="error" role="alert" class="demo-error">{{ error }}</p>
            <SceneView
                :scene="scene"
                :revision="revision"
                :case-id="definition.id + ':' + (definition.frameKey?.(parameters) ?? '')"
                @rendered="rendered = $event"
                @error="error = $event"
            />
            <div class="demo-legend">
                <span v-for="label in labels" :key="String(label.color) + label.label"
                    ><i :style="{ background: label.color }" />{{ t(label.label!) }}</span
                >
            </div>
            <dl v-if="Object.keys(metrics).length" class="demo-metrics">
                <template v-for="(value, key) in metrics" :key="key"
                    ><div>
                        <dt>{{ t(String(key)) }}</dt>
                        <dd>
                            {{ typeof value === 'number' ? Number(value.toPrecision(7)) : value }}
                        </dd>
                    </div></template
                >
            </dl>
        </div>
        <details class="demo-output">
            <summary>{{ t('Full result') }}</summary>
            <pre data-testid="result">{{ result }}</pre>
        </details>
        <details class="demo-code">
            <summary>{{ t('Runnable code') }}</summary>
            <button type="button" @click="copy">{{ copied ? t('Copied') : t('Copy code') }}</button>
            <pre data-testid="code"><code>{{code}}</code></pre>
        </details>
        <p class="api-tags">
            {{ t('APIs') }}:<code v-for="api in definition.apis" :key="api">{{ api }}</code>
        </p>
    </section>
</template>
<style scoped>
.algorithm-playground {
    margin: 24px 0;
    padding: 22px;
    border: 1px solid var(--vp-c-divider);
    border-radius: 16px;
    background: var(--vp-c-bg-soft);
}
.demo-stage {
    display: flow-root;
}
.demo-notice,
.empty-filter {
    font-size: 12px;
    color: var(--vp-c-text-2);
}
.empty-filter button {
    color: var(--vp-c-brand-1);
    text-decoration: underline;
}
.share-url {
    width: 100%;
    font-size: 12px;
    margin-bottom: 12px;
}
.gallery-filter {
    display: flex;
    align-items: end;
    gap: 12px;
    flex-wrap: wrap;
}
.gallery-filter label {
    flex: 1;
    min-width: 130px;
}
.gallery-filter span {
    font-size: 12px;
    color: var(--vp-c-text-2);
    padding-bottom: 6px;
}
.algorithm-playground input:not([type='range']),
.algorithm-playground select {
    background: var(--vp-c-bg);
    border: 1px solid var(--vp-c-divider);
    border-radius: 6px;
    padding: 6px 8px;
    max-width: 100%;
    color: var(--vp-c-text-1);
}
.gallery-filter input,
.gallery-filter select,
.case-picker select {
    display: block;
    width: 100%;
    margin-top: 4px;
}
.case-picker {
    display: block;
    margin-top: 16px;
}
.demo-title {
    margin: 24px 0 8px !important;
    border: 0 !important;
    padding: 0 !important;
}
.demo-description {
    font-size: 14px;
    color: var(--vp-c-text-2);
    line-height: 1.75;
}
.parameter-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 12px;
}
.parameter {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: 13px;
}
.parameter > span {
    width: 100%;
    font-weight: 600;
}
.parameter input[type='range'] {
    min-width: 70px;
    flex: 1;
    accent-color: #6366f1;
}
.number-input {
    width: 70px;
}
.parameter select {
    width: 100%;
}
.demo-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin: 18px 0;
    font-size: 12px;
}
.demo-actions button,
.demo-code button {
    border: 1px solid var(--vp-c-divider);
    background: var(--vp-c-bg);
    padding: 5px 12px;
    border-radius: 6px;
}
.demo-actions span {
    margin-left: auto;
    color: var(--vp-c-text-2);
}
.demo-error {
    background: #fee2e2;
    color: #991b1b;
    padding: 12px;
    overflow-wrap: anywhere;
}
.demo-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    margin: 10px 0;
    font-size: 11px;
}
.demo-legend span {
    display: flex;
    align-items: center;
    gap: 5px;
}
.demo-legend i {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    display: inline-block;
}
.demo-metrics {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin: 14px 0;
}
.demo-metrics > div {
    background: var(--vp-c-bg);
    padding: 8px 12px;
    min-width: 95px;
    border-radius: 8px;
}
.demo-metrics dt {
    font-size: 11px;
    color: var(--vp-c-text-2);
}
.demo-metrics dd {
    margin: 3px 0 0;
    font-size: 15px;
    font-variant-numeric: tabular-nums;
}
.demo-output,
.demo-code {
    border-top: 1px solid var(--vp-c-divider);
    padding-top: 10px;
    margin-top: 12px;
    font-size: 13px;
}
.demo-output pre,
.demo-code pre {
    white-space: pre;
    overflow: auto;
    max-height: 420px;
    font-size: 12px;
    background: var(--vp-c-bg);
    padding: 12px;
    border-radius: 6px;
    line-height: 1.7;
}
.demo-code button {
    float: right;
    margin-top: 5px;
}
.api-tags {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 11px;
    color: var(--vp-c-text-2);
}
@media (max-width: 600px) {
    .algorithm-playground {
        padding: 12px;
    }
    .parameter-grid {
        grid-template-columns: 1fr 1fr;
    }
    .parameter input[type='range'] {
        width: 50%;
        min-width: 20px;
    }
    .number-input {
        width: 58px;
    }
}
</style>
