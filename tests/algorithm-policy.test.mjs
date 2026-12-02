import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceAlgorithmErrors } from '../scripts/algorithm-policy.mjs';
test('algorithm policy rejects external, transitive and computed algorithm imports', () => {
    for (const source of [
        "import d from 'decimal.js';",
        "export * from 'earcut';",
        "type D = import('geographiclib-geodesic').Geodesic;",
        "const x = import('https://example.com/solver.js');",
        'const x = import(moduleName);',
        "const x = require('clipper');",
        "import x from '../../node_modules/algorithm/index.ts';",
        "import x from './solver.js';",
        "import x from './solver.wasm';",
        "import x from 'three';",
    ])
        assert.ok(sourceAlgorithmErrors('src/alg/probe.ts', source).length, source);
    assert.deepEqual(
        sourceAlgorithmErrors('src/alg/probe.ts', "import x from '../math/Vec3';"),
        [],
    );
    assert.deepEqual(sourceAlgorithmErrors('src/glview.ts', "import x from 'three';"), []);
    assert.ok(sourceAlgorithmErrors('src/glview.ts', "import x from 'earcut';").length);
});
