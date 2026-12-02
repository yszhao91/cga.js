import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import { defineAsyncComponent } from 'vue';
const GeometryDemo = defineAsyncComponent(() => import('./GeometryDemo.vue'));
const AlgorithmPlayground = defineAsyncComponent(() => import('./AlgorithmPlayground.vue'));

export default {
    extends: DefaultTheme,
    enhanceApp({ app }) {
        app.component('distance', GeometryDemo);
        app.component('intersect', GeometryDemo);
        app.component('AlgorithmPlayground', AlgorithmPlayground);
    },
} satisfies Theme;
