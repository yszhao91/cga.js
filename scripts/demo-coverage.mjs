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
    const markdown = `# Example coverage (${report.version})\n\n${demos.length} interactive cases map ${inventory.length} public entries. Geometry queries additionally cover 225 ordered pairs. Entry mapping is not proof of numerical correctness; analytical and reference tests check behavior.\n\n[Full JSON inventory](https://github.com/yszhao91/cga.js/blob/master/.release/demo-coverage.json) · [Playground](./playground.md) · [Gallery](./gallery.md)\n\nRegenerate with npm run demos:check -- --write.\n`;
    const chineseMarkdown = `# 示例覆盖（${report.version}）\n\n${demos.length} 个可操作案例映射 ${inventory.length} 个公开入口，几何查询另覆盖 225 种有序组合。入口映射不代表数值正确性，解析与参考测试另行校验。\n\n[完整 JSON 清单](https://github.com/yszhao91/cga.js/blob/master/.release/demo-coverage.json) · [演示](./playground.md) · [图册](./gallery.md)\n\n通过 npm run demos:check -- --write 更新。\n`;
    if (process.argv.includes('--write')) {
        fs.writeFileSync('docs/guide/demo-coverage.md', markdown);
        fs.writeFileSync('docs/zh/guide/demo-coverage.md', chineseMarkdown);
        fs.writeFileSync('.release/demo-coverage.json', JSON.stringify(report, null, 4) + '\n');
    } else {
        if (
            fs.readFileSync('docs/zh/guide/demo-coverage.md', 'utf8').replaceAll('\r\n', '\n') !==
            chineseMarkdown
        )
            throw Error('Chinese coverage summary is stale');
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
