const { test } = require('node:test');
const assert = require('node:assert/strict');
const c = require('../dist/index.cjs');
const profile = [c.v3(-1, -1, 0), c.v3(1, -1, 0), c.v3(1, 1, 0), c.v3(-1, 1, 0)];
function validate(mesh) {
    assert.ok(mesh.position.length > 0);
    assert.ok(mesh.position.every(Number.isFinite));
    assert.equal(mesh.normal.length, mesh.position.length);
    assert.equal(mesh.uv.length, (mesh.position.length / 3) * 2);
    assert.ok(
        mesh.index.every((i) => Number.isInteger(i) && i >= 0 && i < mesh.position.length / 3),
    );
}
function volume(mesh) {
    let sum = 0;
    const indices = mesh.index ?? Array.from({ length: mesh.position.length / 3 }, (_, i) => i);
    for (let i = 0; i < indices.length; i += 3) {
        const [a, b, d] = indices
            .slice(i, i + 3)
            .map((index) => c.v3().fromArray(mesh.position, index * 3));
        sum += a.dot(b.clone().cross(d)) / 6;
    }
    return sum;
}
test('sweeps keep inputs, holes, caps, attributes and local indices coherent', () => {
    const options = { shape: profile, path: [c.v3(), c.v3(0, 0, 2)] },
        before = JSON.stringify(options),
        solid = c.extrude(options);
    validate(solid);
    assert.ok(Math.abs(volume(solid) - 8) < 1e-8);
    assert.equal(JSON.stringify(options), before);
    const hole = [c.v3(-0.5, -0.5, 0), c.v3(0.5, -0.5, 0), c.v3(0.5, 0.5, 0), c.v3(-0.5, 0.5, 0)],
        hollow = c.extrude({ ...options, holes: [hole] });
    validate(hollow);
    assert.ok(Math.abs(volume(hollow) - 6) < 1e-8, `${volume(hollow)}`);
    for (const jtType of [c.JoinType.Square, c.JoinType.Round, c.JoinType.Miter]) {
        const mesh = c.extrudeNext({
            shape: profile,
            path: [c.v3(), c.v3(0, 0, 4), c.v3(4, 0, 4)],
            jtType,
        });
        validate(mesh);
        assert.ok(volume(mesh) > 0);
    }
    for (const etType of [c.EndType.Square, c.EndType.Round, c.EndType.Butt])
        validate(c.extrudeNext({ ...options, etType }));
    const unindexed = c.extrude({ ...options, autoIndex: false });
    assert.equal(unindexed.index, undefined);
    assert.equal(unindexed.position.length % 9, 0);
    const shape = new c.Shape(profile, [hole]);
    assert.equal(shape.containsPoint(c.v3()), false);
    assert.ok(Math.abs(shape.queryDistance(c.v3()).distance - 0.5) < 1e-8);
    assert.equal(shape.clone().holes.length, 1);
    const collection = new c.ArrayObject(1, 2, 3, 4);
    assert.deepEqual(
        collection.classify((a, b) => a % 2 === b % 2),
        [
            [1, 3],
            [2, 4],
        ],
    );
    assert.deepEqual([...collection.clone()], [1, 2, 3, 4]);
    const segments = [
        new c.Segment(c.v3(1, 0, 0), c.v3(2, 0, 0)),
        new c.Segment(c.v3(1, 0, 0), c.v3()),
    ];
    const chains = c.compose(segments);
    assert.equal(chains.length, 1);
    assert.ok(chains[0][0].p1.equals(chains[0][1].p0));
});
test('optional Three.js entry imports in ESM/CJS and adapts modern BufferGeometry CSG', async () => {
    const three = require('three'),
        adapter = require('@xort/cga/three'),
        esm = await import('@xort/cga/three');
    assert.equal(typeof esm.GLView, 'function');
    const a = new adapter.ThreeBSP(new three.BoxGeometry(1, 1, 1)),
        geometry = new three.BoxGeometry(1, 1, 1);
    geometry.translate(0.5, 0, 0);
    const b = new adapter.ThreeBSP(geometry),
        output = a.intersect(b).toGeometry();
    assert.ok(output.getAttribute('position').count > 0);
    const mesh = { position: Array.from(output.getAttribute('position').array) };
    assert.ok(Math.abs(volume(mesh) - 0.5) < 1e-6);
    const light = new adapter.BreathLight();
    light.update(1000);
    assert.ok(
        light.children.every((ring) => ring.material.opacity >= 0 && ring.material.opacity <= 1),
    );
    light.dispose();
    assert.equal(light.children.length, 0);
    assert.throws(() => new adapter.GLView(), /browser/);
    output.dispose();
    geometry.dispose();
});
