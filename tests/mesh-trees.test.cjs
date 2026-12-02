const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
    Plane,
    BufferGeometry,
    splitPlaneGeometry,
    PolyTree,
    BSP,
    v3,
} = require('../dist/index.cjs');
const cube = {
    position: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1],
    index: [
        0, 3, 2, 0, 2, 1, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1,
        2, 6, 1, 6, 5,
    ],
};
function volume(mesh) {
    let sum = 0;
    for (let i = 0; i < mesh.index.length; i += 3) {
        const [a, b, c] = mesh.index
            .slice(i, i + 3)
            .map((index) => v3().fromArray(mesh.position, index * 3));
        sum += a.dot(b.clone().cross(c)) / 6;
    }
    return sum;
}
const ring = (a, b) => [v3(a, a, 0), v3(b, a, 0), v3(b, b, 0), v3(a, b, 0)];
test('plane mesh split caps preserve volumes, attributes and buffer metadata', () => {
    const plane = new Plane(v3(1, 0, 0), -0.5),
        mesh = { ...cube, normal: Array(24).fill(0), uv: Array(16).fill(0) },
        parts = Plane.splitGeometry(plane, mesh, { cap: true });
    assert.ok(Math.abs(volume(parts.positive) - 0.5) < 1e-8);
    assert.ok(Math.abs(volume(parts.negative) - 0.5) < 1e-8);
    for (const part of [parts.positive, parts.negative]) {
        assert.equal(part.normal.length, part.position.length);
        assert.equal(part.uv.length, (part.position.length / 3) * 2);
    }
    const buffer = new BufferGeometry().setFromGeometry(mesh);
    buffer.userData = { id: 1 };
    const result = splitPlaneGeometry(plane, buffer, { cap: true });
    assert.ok(result.positive.getAttribute('normal'));
    assert.ok(result.positive.getAttribute('uv'));
    assert.deepEqual(result.positive.userData, { id: 1 });
    assert.throws(
        () => Plane.splitGeometry(plane, { position: [0, 0, 0], index: [0, 1, 2] }),
        RangeError,
    );
    const open = { position: [-1, 0, 0, 1, 0, 0, 1, 1, 0], index: [0, 1, 2] };
    assert.throws(
        () => Plane.splitGeometry(new Plane(v3(1, 0, 0), 0), open, { cap: true }),
        /closed manifold/,
    );
});
test('polygon hierarchy distinguishes outer, hole and island independent of order', () => {
    const tree = new PolyTree().buildContours([ring(2, 8), ring(4, 6), ring(0, 10)]);
    assert.equal(tree.contours.length, 1);
    assert.equal(tree.contours[0].children[0].isHole, true);
    assert.equal(tree.contours[0].children[0].children[0].depth, 2);
    assert.equal(tree.containsPoint(v3(1, 1, 0)), true);
    assert.equal(tree.containsPoint(v3(3, 3, 0)), false);
    assert.equal(tree.containsPoint(v3(5, 5, 0)), true);
    assert.throws(() => new PolyTree().buildContours([ring(0, 3), ring(2, 4)]), /boundaries/);
    const points = Array.from({ length: 30 }, (_, i) => v3(i, i % 3, 0)),
        bsp = BSP.fromPoints(points, 3);
    assert.ok(bsp.plane);
    assert.equal(bsp.find(() => true).length, 30);
    assert.ok(bsp.queryPoint(v3(1, 1, 0)).some((p) => p.equals(v3(1, 1, 0))));
});
