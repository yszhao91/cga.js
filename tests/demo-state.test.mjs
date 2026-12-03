import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
test('demo links preserve parameters and reject unknown, non-finite or out-of-range values', async () => {
    const server = await createServer({
        configFile: false,
        logLevel: 'error',
        server: { middlewareMode: true },
    });
    try {
        const { demoHash, readDemoState } = await server.ssrLoadModule(
            '/docs/.vitepress/theme/demos/state.ts',
        );
        const definitions = [
            {
                id: 'demo',
                controls: [
                    { key: 'x', value: 1, min: 0, max: 3, step: 0.5 },
                    {
                        key: 'mode',
                        value: '无',
                        options: [
                            { label: '无', value: '无' },
                            { label: '有', value: '有' },
                        ],
                    },
                ],
            },
        ];
        assert.deepEqual(
            readDemoState(demoHash('demo', { x: 2.5, mode: '有' }), definitions).parameters,
            { x: 2.5, mode: '有' },
        );
        for (const raw of ['NaN', 'Infinity', '-1', '4', '.1', '']) {
            const state = readDemoState('#demo?x=' + raw, definitions);
            assert.ok(state.invalid);
            assert.equal(state.parameters.x, 1);
        }
        assert.equal(readDemoState('#unknown', definitions), undefined);
        assert.equal(readDemoState('#%broken', definitions), undefined);
        assert.ok(readDemoState('#demo?mode=unexpected', definitions).invalid);
        const { demos } = await server.ssrLoadModule('/docs/.vitepress/theme/demos/catalog.ts');
        const restored = readDemoState('#mesh-split-volume?cap=%E6%98%AF&z=1.5', demos);
        assert.equal(restored.invalid, false);
        assert.equal(restored.parameters.cap, 'Yes');
    } finally {
        await server.close();
    }
});
