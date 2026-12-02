import fs from 'node:fs';
import { createServer } from 'vite';
import * as cga from '../dist/index.js';
import { shaders } from '../dist/shaders.js';
import * as adapters from '../dist/three.js';
const server = await createServer({
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true },
});
try {
    const { demos } = await server.ssrLoadModule('/docs/.vitepress/theme/demos/catalog.ts');
    const ids = new Set();
    for (const d of demos) {
        if (ids.has(d.id)) throw new Error('Duplicate demo ' + d.id);
        ids.add(d.id);
        if (!d.controls.length || !d.apis.length) throw new Error('Incomplete demo ' + d.id);
    }
    const inventory = [
        ...Object.entries(cga)
            .filter(([, v]) => typeof v === 'function')
            .map(([k]) => k),
        ...['GIS', 'IK', 'CSG', 'Robust'].flatMap((ns) =>
            Object.entries(cga[ns])
                .filter(([, v]) => typeof v === 'function')
                .map(([k]) => ns + '.' + k),
        ),
        ...Object.keys(adapters),
        ...Object.keys(shaders.noise).map((k) => 'shaders.noise.' + k),
        'shaders.cga',
        'shaders.common',
    ];
    const mapped = inventory.map((api) => ({
        api,
        cases: demos.filter((d) =>
            d.apis.some((ref) => ref === api || (!api.includes('.') && ref.startsWith(api + '.'))),
        ),
    }));
    const missing = mapped.filter((m) => !m.cases.length).map((m) => m.api);
    if (missing.length) throw new Error('Public algorithms without demos: ' + missing.join(', '));
    const report = {
        version: cga.version ?? JSON.parse(fs.readFileSync('package.json', 'utf8')).version,
        cases: demos.length,
        exports: inventory.length,
        geometryCombinations: 225,
        coverage: mapped.map(({ api, cases }) => ({ api, cases: cases.map((d) => d.id) })),
    };
    const markdown =
        `# 算法示例覆盖清单（${report.version}）\n\n由 \`npm run demos:check\` 从实际包导出和示例目录生成。${demos.length} 个可交互案例覆盖 ${inventory.length} 个公开计算入口、类/命名空间及 GLSL 模块。常量、类型声明、简单属性访问和每个类的重载不单独计数；几何距离案例另覆盖全部 **15 × 15 = 225** 种有序组合。这里表示入口有示例，数值正确性仍由解析、随机与退化测试验证。\n\n新增公开入口却没有示例时，检查会失败。浏览器检查会逐例运行、修改数值参数并重置，同时验证全部几何组合。\n\n| 公开入口 | 可操作示例 |\n| --- | --- |\n` +
        mapped
            .map(
                ({ api, cases }) =>
                    `| \`${api}\` | ${cases.map((d) => `[${d.title}](./playground.html#${d.id})`).join(' · ')} |`,
            )
            .join('\n') +
        '\n';
    if (process.argv.includes('--write')) {
        fs.writeFileSync('docs/guide/demo-coverage.md', markdown);
        fs.writeFileSync('.release/demo-coverage.json', JSON.stringify(report, null, 4) + '\n');
    } else {
        if (
            fs.readFileSync('docs/guide/demo-coverage.md', 'utf8').replaceAll('\r\n', '\n') !==
            markdown
        )
            throw new Error('Demo coverage table is stale; run npm run demos:check -- --write');
    }
    console.log(
        `Demo coverage: ${demos.length} cases, ${inventory.length} public entries, 225 geometry combinations, no missing entries`,
    );
} finally {
    await server.close();
}
