import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const pages = [
    'index',
    'api',
    'experimental',
    'meshes',
    'internal-algorithms',
    'architecture',
    'playground',
    'gallery',
];
const withoutCode = (text) => text.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
for (const page of pages) {
    const english = fs.readFileSync(`docs/guide/${page}.md`, 'utf8');
    const chinese = fs.readFileSync(`docs/zh/guide/${page}.md`, 'utf8');
    assert.ok(
        !/\p{Script=Han}/u.test(withoutCode(english)),
        `Default guide must be English: ${page}`,
    );
    assert.ok(/\p{Script=Han}/u.test(chinese), `Missing Chinese content: ${page}`);
    assert.ok(
        english.split('\n').length <= 100 && chinese.split('\n').length <= 100,
        `Keep usage guides focused: ${page}`,
    );
}
const englishReadme = fs.readFileSync('readme.md', 'utf8'),
    chineseReadme = fs.readFileSync('README_zh-CN.md', 'utf8');
const images = (text) => [...text.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1]);
assert.equal(
    images(englishReadme).filter((s) => s.includes('/images/demos/')).length,
    6,
    'Retain the full illustrated README',
);
assert.deepEqual(
    images(englishReadme),
    images(chineseReadme),
    'README language copies must retain the same media',
);
assert.ok(
    !/\p{Script=Han}/u.test(withoutCode(englishReadme.replace('简体中文', ''))),
    'Default README must be English',
);
assert.ok(!/\p{Script=Han}/u.test(JSON.parse(fs.readFileSync('package.json', 'utf8')).description));

const walk = (directory) =>
    fs
        .readdirSync(directory, { withFileTypes: true })
        .flatMap((e) =>
            e.isDirectory() ? walk(path.join(directory, e.name)) : [path.join(directory, e.name)],
        );
for (const file of ['docs/guide', 'docs/maintainers']
    .flatMap(walk)
    .filter((f) => f.endsWith('.md'))) {
    assert.ok(
        fs.existsSync(file.replace(/^docs[\\/]/, 'docs/zh/')),
        'Missing locale counterpart: ' + file,
    );
}
const server = await createServer({
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true },
});
try {
    const config = (await server.ssrLoadModule('/docs/.vitepress/config.mts')).default;
    assert.equal(config.locales.root.lang, 'en');
    assert.equal(config.locales.zh.lang, 'zh-Hans');
    for (const locale of Object.values(config.locales)) {
        const sidebar = locale.themeConfig.sidebar;
        assert.ok(sidebar.flatMap((s) => s.items).length <= 12, 'Keep the main navigation focused');
        assert.ok(
            !sidebar
                .flatMap((s) => s.items)
                .some((s) => /review-|gaps|coverage|upgrades/.test(s.link)),
            'Maintenance inventories do not belong in the main navigation',
        );
    }
    const { demos } = await server.ssrLoadModule('/docs/.vitepress/theme/demos/catalog.ts');
    const { chinese } = await server.ssrLoadModule('/docs/.vitepress/theme/translations.ts');
    for (const demo of demos) {
        for (const text of [
            demo.title,
            demo.description,
            demo.category,
            ...demo.controls.flatMap((c) => [c.label, ...(c.options ?? []).map((o) => o.label)]),
        ]) {
            assert.ok(
                !/\p{Script=Han}/u.test(text),
                `Default demo text must be English: ${demo.id}: ${text}`,
            );
            if (
                /[a-z]{3}/i.test(text) &&
                !/^(GIS|Point|Line|Ray|Segment|Plane|Triangle|Rectangle|Circle|Disk|Sphere|Capsule|Box|Polyline|Polygon|Shape|Butt|Square|Round|Extrude|extrudeNext|extrude_obsolete|extrudeToGeometryBuffer|intersection|union|difference|xor)$/.test(
                    text,
                )
            )
                assert.ok(chinese[text], `Missing Chinese translation: ${demo.id}: ${text}`);
        }
    }
    console.log(
        `Bilingual documentation verified: ${pages.length} focused guides per locale, full README media, ${demos.length} localized examples`,
    );
} finally {
    await server.close();
}
