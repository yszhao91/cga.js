<script setup lang="ts">
import { computed } from 'vue';
import { withBase } from 'vitepress';
import { previews } from './demos/previews';
import { demoHash } from './demos/state';
const props = defineProps<{ limit?: number }>();
const items = computed(() => (props.limit ? previews.slice(0, props.limit) : previews));
const target = (p: (typeof previews)[number]) =>
    withBase('/guide/playground.html') + demoHash(p.id, p.parameters);
</script>
<template>
    <div class="preview-grid">
        <article v-for="item in items" :key="item.id" class="preview-card">
            <a :href="target(item)"
                ><img
                    :src="withBase('/images/demos/' + item.id + '.jpg')"
                    :alt="item.title + '真实运行截图'"
                    loading="lazy"
                    decoding="async"
                    width="960"
                    height="420"
                />
                <h3>{{ item.title }}</h3></a
            >
            <p>{{ item.caption }}</p>
            <div class="preview-links">
                <a :href="target(item)">操作同一场景 →</a
                ><a
                    :href="withBase('/images/demos/' + item.id + '-context.jpg')"
                    target="_blank"
                    rel="noopener"
                    >完整截图</a
                >
            </div>
        </article>
    </div>
</template>
<style scoped>
.preview-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
    margin: 24px 0;
}
.preview-card {
    border: 1px solid var(--vp-c-divider);
    border-radius: 12px;
    overflow: hidden;
    background: var(--vp-c-bg-soft);
}
.preview-card img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 2.15;
    background: #f4f7fc;
    object-fit: contain;
}
.preview-card h3 {
    margin: 16px 18px 8px;
    font-size: 17px;
    line-height: 1.5;
}
.preview-card p {
    margin: 0 18px 12px;
    font-size: 13px;
    color: var(--vp-c-text-2);
    line-height: 1.8;
}
.preview-links {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin: 14px 18px 18px;
    font-size: 12px;
}
@media (max-width: 640px) {
    .preview-grid {
        grid-template-columns: 1fr;
    }
}
</style>
