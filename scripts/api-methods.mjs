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
    const markdown = `# Method-level example coverage (${report.version})\n\n${report.classCount} classes declare ${report.methodCount} own public methods: ${report.explicit} explicit demo tags, ${report.sharedQuery} shared-query mappings, ${report.noSeparateDemo} without separate tags. Tags are not execution traces; absent tags do not prove absent implementation or tests.\n\n[Full JSON inventory](https://github.com/yszhao91/cga.js/blob/master/.release/api-methods.json) · [Playground](./playground.md) · [Roadmap](./architecture.md)\n\nRegenerate with npm run api:check -- --write.\n`;
    const chineseMarkdown = `# 方法级示例覆盖（${report.version}）\n\n${report.classCount} 个类声明 ${report.methodCount} 个自身公有方法；${report.explicit} 项显式示例标签，${report.sharedQuery} 项共享查询映射，${report.noSeparateDemo} 项未单独登记。标签不是运行时调用追踪，未登记不等于未实现或未测试。\n\n[完整 JSON 清单](https://github.com/yszhao91/cga.js/blob/master/.release/api-methods.json) · [演示](./playground.md) · [路线图](./architecture.md)\n\n通过 npm run api:check -- --write 更新。\n`;
    if (process.argv.includes('--write')) {
        fs.writeFileSync('.release/api-methods.json', json);
        fs.writeFileSync('docs/guide/method-coverage.md', markdown);
        fs.writeFileSync('docs/zh/guide/method-coverage.md', chineseMarkdown);
    } else {
        if (
            fs.readFileSync('docs/zh/guide/method-coverage.md', 'utf8').replaceAll('\r\n', '\n') !==
            chineseMarkdown
        )
            throw Error('Chinese coverage summary is stale');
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
