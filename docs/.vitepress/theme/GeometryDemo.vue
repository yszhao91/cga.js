<script setup lang="ts">
import AlgorithmPlayground from './AlgorithmPlayground.vue';
import { geometryKinds } from './demos/geometry';
const props = defineProps<{ geo0?: string; geo1?: string }>();
const kind = (value: string | undefined, fallback: string) =>
    geometryKinds.find((k) => k.toLowerCase() === (value ?? '').toLowerCase()) ??
    (value?.toLowerCase() === 'vec3' ? 'Point' : fallback);
</script>
<template>
    <div class="geometry-demo">
        <ClientOnly
            ><AlgorithmPlayground
                compact
                :geo0="kind(props.geo0, 'Point')"
                :geo1="kind(props.geo1, 'Segment')"
        /></ClientOnly>
    </div>
</template>
