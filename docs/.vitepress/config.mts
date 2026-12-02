import { defineConfig } from 'vitepress';

export default defineConfig({
    lang: 'zh-CN',
    title: 'cga.js',
    description: '现代 JavaScript / TypeScript 计算几何库',
    base: '/cga.js/',
    srcExclude: ['.vuepress/**'],
    themeConfig: {
        nav: [
            { text: '指南', link: '/guide/' },
            { text: 'API', link: '/guide/api' },
            { text: '迁移', link: '/guide/migration' },
        ],
        sidebar: [
            {
                text: '几何计算',
                items: [
                    { text: '快速开始', link: '/guide/' },
                    { text: '接口与算法', link: '/guide/api' },
                    { text: '架构', link: '/guide/architecture' },
                    { text: '迁移说明', link: '/guide/migration' },
                    { text: '审核记录', link: '/guide/audit' },
                    { text: '点距离演示', link: '/guide/distPointAll' },
                    { text: '直线距离演示', link: '/guide/distLineAll' },
                    { text: '射线距离演示', link: '/guide/distRayAll' },
                    { text: '线段距离演示', link: '/guide/distSegmentAll' },
                ],
            },
        ],
        socialLinks: [{ icon: 'github', link: 'https://github.com/yszhao91/cga.js' }],
        search: { provider: 'local' },
        footer: { message: 'MIT Licensed' },
    },
});
