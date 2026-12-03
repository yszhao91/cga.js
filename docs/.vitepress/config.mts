import { defineConfig, type DefaultTheme } from 'vitepress';
const description =
    'TypeScript computational geometry for Web3D editors. Unified queries, mesh tools, and zero runtime dependencies.';
const links = (zh: boolean): DefaultTheme.SidebarItem[] => {
    const prefix = zh ? '/zh' : '';
    const item = (en: string, cn: string, path: string) => ({
        text: zh ? cn : en,
        link: prefix + path,
    });
    return [
        {
            text: zh ? '指南' : 'Guide',
            items: [
                item('Quick start', '快速开始', '/guide/'),
                item('Geometry API', '几何 API', '/guide/api'),
                item('Domain modules', '领域模块', '/guide/experimental'),
                item('Paths and meshes', '路径与网格', '/guide/meshes'),
                item('Internal algorithms', '内部算法', '/guide/internal-algorithms'),
                item('Architecture and roadmap', '架构与路线图', '/guide/architecture'),
            ],
        },
        {
            text: zh ? '示例' : 'Examples',
            items: [
                item('Playground', '算法演示', '/guide/playground'),
                item('Gallery', '演示图册', '/guide/gallery'),
            ],
        },
        {
            text: zh ? '项目' : 'Project',
            collapsed: true,
            items: [
                item('Migration', '迁移说明', '/guide/migration'),
                item('Maintenance', '维护记录', '/maintainers/'),
                item('Release status', '发布状态', '/release-status'),
                item('Support', '支持项目', '/sponsor/'),
            ],
        },
    ];
};
const locale = (zh: boolean) => ({
    label: zh ? '简体中文' : 'English',
    lang: zh ? 'zh-Hans' : 'en',
    description: zh
        ? '面向 Web3D 编辑器的 TypeScript 计算几何库，统一查询、网格工具，核心零运行时依赖。'
        : description,
    themeConfig: {
        nav: [
            { text: zh ? '指南' : 'Guide', link: zh ? '/zh/guide/' : '/guide/' },
            { text: zh ? '演示' : 'Playground', link: (zh ? '/zh' : '') + '/guide/playground' },
            { text: zh ? '图册' : 'Gallery', link: (zh ? '/zh' : '') + '/guide/gallery' },
        ],
        sidebar: links(zh),
        outline: { label: zh ? '本页目录' : 'On this page' },
        docFooter: { prev: zh ? '上一页' : 'Previous', next: zh ? '下一页' : 'Next' },
        sidebarMenuLabel: zh ? '菜单' : 'Menu',
        returnToTopLabel: zh ? '返回顶部' : 'Return to top',
        darkModeSwitchLabel: zh ? '外观' : 'Appearance',
        langMenuLabel: zh ? '切换语言' : 'Change language',
        footer: {
            message: zh
                ? 'MIT 许可 · 内部 TypeScript 算法'
                : 'MIT licensed · Internal TypeScript algorithms',
        },
    },
});
export default defineConfig({
    title: 'cga.js',
    description,
    base: '/cga.js/',
    lang: 'en',
    srcExclude: ['.vuepress/**'],
    locales: { root: locale(false), zh: locale(true) },
    markdown: { headers: { level: [2, 3] } },
    themeConfig: {
        i18nRouting: true,
        socialLinks: [{ icon: 'github', link: 'https://github.com/yszhao91/cga.js' }],
        search: {
            provider: 'local',
            options: {
                locales: {
                    zh: {
                        translations: {
                            button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
                            modal: {
                                noResultsText: '没有找到相关结果',
                                resetButtonTitle: '清空搜索',
                                footer: {
                                    selectText: '选择',
                                    navigateText: '切换',
                                    closeText: '关闭',
                                },
                            },
                        },
                    },
                },
            },
        },
    },
});
