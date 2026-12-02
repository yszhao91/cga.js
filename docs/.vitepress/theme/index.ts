import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import GeometryDemo from './GeometryDemo.vue';

export default {
    extends: DefaultTheme,
    enhanceApp({ app }) {
        app.component('distance', GeometryDemo);
        app.component('intersect', GeometryDemo);
    },
} satisfies Theme;
