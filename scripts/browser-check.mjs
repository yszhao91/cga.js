import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
    await page.goto(
        `http://127.0.0.1:${docs.httpServer.address().port}/cga.js/guide/distPointAll.html`,
    );
    await page.locator('.geometry-demo input').first().fill('3');
    await page.locator('.geometry-demo input').first().dispatchEvent('input');
    if (!(await page.locator('.geometry-demo pre').first().innerText()).includes('distance'))
        throw new Error('Docs demo failed');
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(
        'Browser checks passed: viewer lifecycle, material, 15 GLSL compilations, GPU distance, demos and docs hydration',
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
