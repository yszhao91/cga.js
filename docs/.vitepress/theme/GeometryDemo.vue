<script setup lang="ts">
import { computed, ref } from 'vue';
import * as cga from '../../../src/index';

const props = defineProps<{ geo0?: string; geo1?: string }>();
const height = ref(2);
function shape(name = 'Point') {
    const { v3 } = cga;
    switch (name.toLowerCase()) {
        case 'vec3':
        case 'point':
            return v3(1, height.value, 0);
        case 'line':
            return new cga.Line(v3(), v3(4, 0, 0));
        case 'ray':
            return new cga.Ray(v3(), v3(1, 0, 0));
        case 'segment':
            return new cga.Segment(v3(), v3(4, 0, 0));
        case 'plane':
            return new cga.Plane(v3(0, 1, 0), 0);
        case 'triangle':
            return new cga.Triangle(v3(), v3(4, 0, 0), v3(0, 3, 0));
        case 'rectangle':
            return new cga.Rectangle(v3(), v3(4, 0, 0), v3(4, 3, 0), v3(0, 3, 0));
        case 'sphere':
            return new cga.Sphere(v3(), 1);
        case 'capsule':
            return new cga.Capsule(v3(), v3(4, 0, 0), 1);
        case 'circle':
            return new cga.Circle(v3(), 1, 0, Math.PI * 2, v3(0, 0, 1));
        case 'disk':
            return new cga.Disk(v3(), 1, v3(0, 0, 1));
        default:
            throw new RangeError(`暂未提供 ${name} 的演示`);
    }
}
const result = computed(() => {
    try {
        return {
            value: cga.distance(shape(props.geo0), shape(props.geo1 || 'Segment')),
            error: '',
        };
    } catch (error) {
        return { value: undefined, error: String(error) };
    }
});
const output = computed(() =>
    result.value.value
        ? JSON.stringify(
              {
                  distance: result.value.value.distance,
                  parameters: result.value.value.parameters,
                  closests: result.value.value.closests.map((p) => p.toArray()),
              },
              null,
              2,
          )
        : result.value.error,
);
</script>

<template>
    <section class="geometry-demo">
        <label
            >点的 Y 坐标 <input v-model.number="height" type="range" min="-4" max="5" step="0.1" />
            {{ height }}</label
        >
        <svg
            v-if="result.value"
            viewBox="-2 -6 9 12"
            role="img"
            aria-label="最近点在 XY 平面的投影"
        >
            <path d="M-2 0H7M0-6V6" stroke="#aaa" stroke-width="0.03" />
            <line
                :x1="result.value.closests[0].x"
                :y1="-result.value.closests[0].y"
                :x2="result.value.closests[1].x"
                :y2="-result.value.closests[1].y"
                stroke="#10b981"
                stroke-width="0.06"
            />
            <circle
                v-for="(point, i) in result.value.closests"
                :key="i"
                :cx="point.x"
                :cy="-point.y"
                r="0.12"
                :fill="i ? '#10b981' : '#6366f1'"
            />
        </svg>
        <pre>{{ output }}</pre>
    </section>
</template>

<style scoped>
.geometry-demo {
    padding: 20px;
    border: 1px solid var(--vp-c-divider);
    border-radius: 12px;
    margin: 20px 0;
}
.geometry-demo svg {
    height: 180px;
    width: 100%;
}
.geometry-demo input {
    vertical-align: middle;
}
.geometry-demo pre {
    font-size: 12px;
    white-space: pre-wrap;
    overflow: auto;
}
</style>
