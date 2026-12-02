const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');

function smoke(c) {
    const r = c.distance(c.v3(1, 2, 0), new c.Segment(c.v3(), c.v3(4, 0, 0)));
    assert.equal(r.distance, 2);
    assert.equal(r.parameters[1], 0.25);
    const square = [c.v3(), c.v3(2, 0, 0), c.v3(2, 2, 0), c.v3(0, 2, 0)];
    assert.equal(c.clipPolygons([square], [square], 'intersection')[0].length, 4);
    assert.equal(c.convexHull(square).length, 4);
}
test('package main, UMD and actual browser global', () => {
    smoke(require('..'));
    smoke(require('@xort/cga'));
    const context = {};
    vm.createContext(context);
    vm.runInContext(
        fs.readFileSync(path.join(__dirname, '../build/@xort_cga.js'), 'utf8'),
        context,
    );
    smoke(context.cga);
});
test('ES module has usable named exports', async (t) => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'cga-esm-'));
    t.after(() => {
        if (path.dirname(directory) !== path.resolve(os.tmpdir()))
            throw Error('Unsafe temporary path');
        fs.rmSync(directory, { recursive: true, force: true });
    });
    const output = path.join(directory, 'cga.mjs');
    fs.copyFileSync(path.join(__dirname, '../build/cga.esm.js'), output);
    smoke(await import(pathToFileURL(output).href));
});
test('public TypeScript interface compiles without source aliases', () => {
    execFileSync(
        process.execPath,
        [
            path.join(path.dirname(require.resolve('@typescript/native/package.json')), 'bin/tsc'),
            '-p',
            path.join(__dirname, 'tsconfig.json'),
        ],
        { stdio: 'pipe' },
    );
});
test('conditional exports support ESM and cross-format geometry operands', async () => {
    const esm = await import('@xort/cga'),
        cjs = require('@xort/cga');
    smoke(esm);
    assert.equal(
        cjs.distance(esm.v3(1, 2, 0), new cjs.Segment(cjs.v3(), cjs.v3(4, 0, 0))).distance,
        2,
    );
});
