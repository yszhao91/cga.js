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
            { text: '算法演示', link: '/guide/playground' },
            { text: 'API', link: '/guide/api' },
            { text: '迁移', link: '/guide/migration' },
        ],
        sidebar: [
            {
                text: '几何计算',
                items: [
                    { text: '快速开始', link: '/guide/' },
                    { text: '算法交互示例', link: '/guide/playground' },
                    { text: '全部示例覆盖', link: '/guide/demo-coverage' },
                    { text: '自有多边形内核', link: '/guide/polygon-kernels' },
                    { text: '依赖与工具升级', link: '/guide/upgrades-0.1.2' },
                    { text: '接口与算法', link: '/guide/api' },
                    { text: '架构', link: '/guide/architecture' },
                    { text: '高精度 / CSG / IK / GIS', link: '/guide/experimental' },
                    { text: '路径、网格与渲染', link: '/guide/meshes' },
                    { text: '迁移说明', link: '/guide/migration' },
                    { text: '审核记录', link: '/guide/audit' },
                    { text: '0.1.2 缺口清单', link: '/guide/gaps' },
                    { text: '0.1.2 迁移', link: '/guide/migration-0.1.2' },
                    { text: '0.1.1 迁移', link: '/guide/migration-0.1.1' },
                    { text: '版本与发布', link: '/guide/releasing' },
                    { text: '发布状态', link: '/release-status' },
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
