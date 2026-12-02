import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkGallery } from './gallery-check.mjs';
const root = fileURLToPath(new URL('..', import.meta.url));
const servers = [];
let browser;
try {
    const demo = await preview({
        root: path.join(root, 'examples'),
        configFile: false,
        build: { outDir: path.join(root, 'demo-dist') },
        preview: { host: '127.0.0.1', port: 0, strictPort: true },
    });
    servers.push(demo);
    const docs = await preview({
        root,
        configFile: false,
        base: '/cga.js/',
        build: { outDir: path.join(root, 'docs/.vitepress/dist') },
        preview: { host: '127.0.0.1', port: 0, strictPort: true },
    });
    servers.push(docs);
    const channel =
        process.env.CGA_BROWSER_CHANNEL ??
        (process.platform === 'win32' && !fs.existsSync(chromium.executablePath())
            ? 'msedge'
            : undefined);
    browser = await chromium.launch({
        channel,
        headless: true,
        args: ['--enable-unsafe-swiftshader'],
    });
    const page = await browser.newPage(),
        errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    const demoURL = `http://127.0.0.1:${demo.httpServer.address().port}`;
    await page.goto(demoURL + '/modules.html');
    await page.waitForFunction(() => globalThis.__cgaValidation?.done, {}, { timeout: 30000 });
    const validation = await page.evaluate(() => globalThis.__cgaValidation);
    if (validation.errors.length || validation.compiled !== 15)
        throw new Error(JSON.stringify(validation));
    await page.goto(demoURL + '/');
    await page.locator('#height').fill('4');
    await page.locator('#height').dispatchEvent('input');
    if (!(await page.locator('#result').innerText()).includes('"distance": 4'))
        throw new Error('Demo did not recalculate');
    const docsURL = `http://127.0.0.1:${docs.httpServer.address().port}/cga.js`;
    const gallery = await checkGallery(page, docsURL);
    if (gallery.failures.length)
        throw new Error('Gallery failed: ' + JSON.stringify(gallery.failures));
    for (const kind of ['Point', 'Line', 'Ray', 'Segment']) {
        await page.goto(`${docsURL}/guide/dist${kind}All.html`);
        await page.waitForFunction(() => {
            const e = document.querySelector('.algorithm-playground');
            return e && Number(e.dataset.revision) > 0 && e.dataset.busy === 'false';
        });
        if (await page.locator('.algorithm-playground').getAttribute('data-error'))
            throw new Error('Legacy demo failed ' + kind);
        if ((await page.locator('[data-control=a]').inputValue()) !== kind)
            throw new Error('Legacy geometry mismatch ' + kind);
    }
    await page.goto(docsURL + '/guide/cy/trianglution.html');
    await page.waitForFunction(
        () => document.querySelector('.algorithm-playground')?.dataset.case === 'triangulation',
    );
    await page.goto(docsURL + '/guide/point.html');
    await page.waitForFunction(
        () => document.querySelector('.algorithm-playground')?.dataset.busy === 'false',
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(docsURL + '/guide/playground.html#triangulation');
    await page.waitForFunction(
        () => document.querySelector('.algorithm-playground')?.dataset.case === 'triangulation',
    );
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
        throw new Error('Mobile layout overflows');
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(
        `Browser checks passed: ${gallery.total} cases with actual canvas changes, 225 geometry combinations, legacy routes, mobile layout, viewer lifecycle, 15 GLSL compilations and GPU distance`,
    );
} finally {
    await browser?.close();
    await Promise.all(
        servers.map(
            (server) =>
                new Promise((resolve, reject) =>
                    server.httpServer.close((error) => (error ? reject(error) : resolve())),
                ),
        ),
    );
}
