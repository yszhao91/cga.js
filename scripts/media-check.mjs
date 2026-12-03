import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { sourceFingerprint, digest, jpegSize } from './media-utils.mjs';
const manifest = JSON.parse(fs.readFileSync('.release/screenshots.json', 'utf8'));
assert.equal(
    manifest.version,
    JSON.parse(fs.readFileSync('package.json', 'utf8')).version,
    'Screenshot version is stale',
);
assert.equal(
    manifest.sourceFingerprint,
    sourceFingerprint(),
    'Source changed; regenerate screenshots with npm run docs:screenshots',
);
const server = await createServer({
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true },
});
try {
    const { demos } = await server.ssrLoadModule('/docs/.vitepress/theme/demos/catalog.ts'),
        { previews } = await server.ssrLoadModule('/docs/.vitepress/theme/demos/previews.ts');
    const { readDemoState } = await server.ssrLoadModule('/docs/.vitepress/theme/demos/state.ts');
    for (const [link] of fs
        .readFileSync('readme.md', 'utf8')
        .concat(fs.readFileSync('README_zh-CN.md', 'utf8'))
        .matchAll(/https:\/\/yszhao91\.github\.io\/cga\.js\/[^\s)"<>]+/g)) {
        const url = new URL(link);
        if (url.pathname.includes('/images/demos/'))
            assert.ok(
                fs.existsSync('docs/public/' + url.pathname.slice('/cga.js/'.length)),
                'README screenshot missing: ' + link,
            );
        if (url.pathname.endsWith('/guide/playground.html') && url.hash) {
            const state = readDemoState(url.hash, demos);
            assert.ok(state && !state.invalid, 'README scene link invalid: ' + link);
        }
    }
    assert.deepEqual(
        manifest.entries.map((e) => e.id),
        previews.map((e) => e.id),
    );
    let images = 0;
    for (const entry of manifest.entries) {
        assert.ok(demos.some((d) => d.id === entry.id));
        for (const asset of entry.assets) {
            assert.ok(asset.path.startsWith('docs/public/images/demos/'));
            const bytes = fs.readFileSync(asset.path);
            assert.equal(digest(bytes), asset.sha256);
            assert.deepEqual(jpegSize(bytes), { width: asset.width, height: asset.height });
            assert.ok(asset.width >= 600 && asset.height >= 300);
            images++;
        }
    }
    console.log(
        `Media verified: ${manifest.entries.length} scenes, ${images} images, source fingerprint and dimensions`,
    );
} finally {
    await server.close();
}
