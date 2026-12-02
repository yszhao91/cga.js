import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';
import { sourceFingerprint, digest, jpegSize } from './media-utils.mjs';
const loader = await createServer({
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true },
});
let browser, server;
try {
    const { previews } = await loader.ssrLoadModule('/docs/.vitepress/theme/demos/previews.ts');
    const { demoHash } = await loader.ssrLoadModule('/docs/.vitepress/theme/demos/state.ts');
    server = await preview({
        configFile: false,
        base: '/cga.js/',
        build: { outDir: path.resolve('docs/.vitepress/dist') },
        preview: { host: '127.0.0.1', port: 0 },
    });
    const base = `http://127.0.0.1:${server.httpServer.address().port}/cga.js`;
    browser = await chromium.launch({
        headless: true,
        channel:
            process.env.CGA_BROWSER_CHANNEL ??
            (process.platform === 'win32' && !fs.existsSync(chromium.executablePath())
                ? 'msedge'
                : undefined),
        args: ['--enable-unsafe-swiftshader'],
    });
    const page = await browser.newPage({
            viewport: { width: 1440, height: 1100 },
            deviceScaleFactor: 1,
            colorScheme: 'light',
        }),
        errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    const output = 'docs/public/images/demos';
    fs.mkdirSync(output, { recursive: true });
    const entries = [];
    for (const entry of previews) {
        await page.goto(base + '/guide/playground.html' + demoHash(entry.id, entry.parameters));
        await page.waitForFunction((id) => {
            const e = document.querySelector('.algorithm-playground');
            return (
                e?.dataset.case === id &&
                e.dataset.busy === 'false' &&
                Number(e.dataset.revision) > 0 &&
                Number(e.dataset.rendered) >= Number(e.dataset.revision)
            );
        }, entry.id);
        const root = page.locator('.algorithm-playground');
        if (await root.getAttribute('data-error'))
            throw new Error(entry.id + ': ' + (await root.getAttribute('data-error')));
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(150);
        const assets = [];
        for (const [selector, suffix] of [
            ['.scene-shell', ''],
            ['.demo-stage', '-context'],
        ]) {
            const file = `${output}/${entry.id}${suffix}.jpg`;
            const target = page.locator(selector);
            const bytes = await target.screenshot({
                type: 'jpeg',
                quality: 88,
                animations: 'disabled',
                caret: 'hide',
            });
            fs.writeFileSync(file, bytes);
            assets.push({
                path: file,
                sha256: digest(bytes),
                bytes: bytes.length,
                ...jpegSize(bytes),
            });
        }
        entries.push({
            ...entry,
            url: '/guide/playground.html' + demoHash(entry.id, entry.parameters),
            assets,
        });
        console.log('Captured', entry.id);
    }
    if (errors.length) throw new Error(errors.join('\n'));
    const manifest = {
        version: JSON.parse(fs.readFileSync('package.json', 'utf8')).version,
        sourceFingerprint: sourceFingerprint(),
        capturedAt: new Date().toISOString(),
        browser: await browser.version(),
        viewport: { width: 1440, height: 1100 },
        entries,
    };
    fs.writeFileSync('.release/screenshots.json', JSON.stringify(manifest, null, 4) + '\n');
    console.log(`Captured ${entries.length} scenes / ${entries.length * 2} real browser images`);
} finally {
    await browser?.close();
    await loader.close();
    if (server) await new Promise((resolve) => server.httpServer.close(resolve));
}
