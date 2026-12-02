import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { isDeepStrictEqual } from 'node:util';
import { createServer } from 'vite';
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile),
    parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, '.'),
    program = ts.createProgram(parsed.fileNames, parsed.options),
    checker = program.getTypeChecker();
const server = await createServer({
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true },
});
try {
    const { demos } = await server.ssrLoadModule('/docs/.vitepress/theme/demos/catalog.ts'),
        classes = new Map();
    const resolve = (s) => (s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s);
    const collect = (file, prefix = '') => {
        const source =
            program.getSourceFile(path.resolve(file)) ??
            program.getSourceFiles().find((s) => path.resolve(s.fileName) === path.resolve(file));
        const symbol = checker.getSymbolAtLocation(source);
        walk(symbol, prefix);
    };
    const walk = (module, prefix) => {
        for (const exported of checker.getExportsOfModule(module)) {
            const symbol = resolve(exported),
                name = prefix + exported.name,
                node = symbol.declarations?.find(ts.isClassDeclaration);
            if (node) {
                const key = path.resolve(node.getSourceFile().fileName) + ':' + node.pos;
                if (classes.has(key)) {
                    classes.get(key).aliases.push(name);
                    continue;
                }
                const methods = node.members
                    .filter(
                        (m) =>
                            ts.isMethodDeclaration(m) &&
                            ts.isIdentifier(m.name) &&
                            !m.name.text.startsWith('_') &&
                            !m.modifiers?.some((mod) =>
                                [
                                    ts.SyntaxKind.PrivateKeyword,
                                    ts.SyntaxKind.ProtectedKeyword,
                                ].includes(mod.kind),
                            ),
                    )
                    .map((method) => {
                        const methodName = method.name.text,
                            api = name + '.' + methodName,
                            explicit = demos.filter((d) => d.apis.includes(api)).map((d) => d.id),
                            shared =
                                /^(Vec3|Point|Line|Ray|Segment|Plane|Triangle|Rectangle|Circle|Disk|Sphere|Capsule|Box|Polyline|Polygon|Shape)$/.test(
                                    name,
                                ) &&
                                /^(queryDistance|distance(Point|Line|Ray|Segment|Plane|Triangle|Rectangle|Circle|Disk|Sphere|Capsule|Box|Polyline|Polygon|Shape))$/.test(
                                    methodName,
                                );
                        return {
                            name: methodName,
                            static: !!method.modifiers?.some(
                                (m) => m.kind === ts.SyntaxKind.StaticKeyword,
                            ),
                            coverage: explicit.length
                                ? 'explicit'
                                : shared
                                  ? 'shared-query'
                                  : 'no-separate-demo',
                            examples: explicit.length
                                ? explicit
                                : shared
                                  ? ['geometry-distance']
                                  : [],
                        };
                    });
                classes.set(key, {
                    name,
                    aliases: [],
                    abstract: !!node.modifiers?.some(
                        (m) => m.kind === ts.SyntaxKind.AbstractKeyword,
                    ),
                    methods,
                });
            } else if (['GIS', 'IK', 'CSG', 'Robust'].includes(exported.name) && !prefix)
                walk(symbol, exported.name + '.');
        }
    };
    collect('src/index.ts');
    collect('src/three.ts');
    const values = [...classes.values()].sort((a, b) =>
            a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
        ),
        methods = values.flatMap((c) => c.methods);
    const report = {
        version: JSON.parse(fs.readFileSync('package.json', 'utf8')).version,
        scope: 'Own declared public methods; excludes constructors, accessors, private/protected methods and inherited duplication. An absent dedicated demo is not proof of a missing implementation or test.',
        classCount: values.length,
        methodCount: methods.length,
        explicit: methods.filter((m) => m.coverage === 'explicit').length,
        sharedQuery: methods.filter((m) => m.coverage === 'shared-query').length,
        noSeparateDemo: methods.filter((m) => m.coverage === 'no-separate-demo').length,
        classes: values,
    };
    const json = JSON.stringify(report, null, 4) + '\n';
    const markdown =
        `# 方法级示例登记（${report.version}）\n\n公开入口映射和方法级演示是两个维度。本表从 TypeScript 声明提取 **${report.classCount} 个类的 ${report.methodCount} 个自身公有方法**，不重复继承方法、构造器或访问器。明确标注独立示例 ${report.explicit} 项，共享几何查询案例覆盖 ${report.sharedQuery} 项，其余 ${report.noSeparateDemo} 项尚未单独登记示例。\n\n登记来自示例的 API 标签，不是运行时调用追踪；共享查询表示同类问题由统一入口演示，不保证每个便捷方法都被直接调用。\n\n**未单独登记不等于未实现或未测试**，其中包含数据转换、copy/set、缓存和资源生命周期方法；该数字不应当作“缺失算法数”。标注独立示例也不能替代数值正确性测试。完整条目见[机器清单](https://github.com/yszhao91/cga.js/blob/master/.release/api-methods.json)。\n\n| 类 | 自身方法 | 独立示例标注 | 共享距离查询 | 尚未单独登记 |\n| --- | ---: | ---: | ---: | ---: |\n` +
        values
            .map(
                (c) =>
                    `| \`${c.name}\` | ${c.methods.length} | ${c.methods.filter((m) => m.coverage === 'explicit').length} | ${c.methods.filter((m) => m.coverage === 'shared-query').length} | ${c.methods.filter((m) => m.coverage === 'no-separate-demo').length} |`,
            )
            .join('\n') +
        '\n\n运行 `npm run api:check -- --write` 更新；CI 检查清单是否随公开接口和演示标注同步。下一步优先补矩阵法线/投影、几何变换与缓冲属性等有独立计算语义的方法，参见[本轮复审](./review-0.1.3.md)。\n';
    if (process.argv.includes('--write')) {
        fs.writeFileSync('.release/api-methods.json', json);
        fs.writeFileSync('docs/guide/method-coverage.md', markdown);
    } else {
        if (
            !isDeepStrictEqual(
                JSON.parse(fs.readFileSync('.release/api-methods.json', 'utf8')),
                report,
            ) ||
            fs.readFileSync('docs/guide/method-coverage.md', 'utf8').replaceAll('\r\n', '\n') !==
                markdown
        )
            throw Error('API method inventory stale; run npm run api:check -- --write');
    }
    console.log(
        JSON.stringify({
            classes: report.classCount,
            methods: report.methodCount,
            explicit: report.explicit,
            sharedQuery: report.sharedQuery,
            noSeparateDemo: report.noSeparateDemo,
        }),
    );
} finally {
    await server.close();
}
