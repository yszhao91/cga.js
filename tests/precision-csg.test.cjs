const { test } = require('node:test');
const assert = require('node:assert/strict');
const { HVec3: V, Robust, CSG } = require('../dist/index.cjs');

test('decimal vectors preserve decimal input, mutation, division and cross products', () => {
    assert.deepEqual(new V(1, 2, 3).toJSON(), ['1', '2', '3']);
    assert.deepEqual(new V('0.1', '0.2', '0.3').add(new V('0.2', '0.3', '0.4')).toJSON(), [
        '0.3',
        '0.5',
        '0.7',
    ]);
    assert.deepEqual(new V(2, 4, 6).divideScalar(2).toJSON(), ['1', '2', '3']);
    assert.deepEqual(V.UnitX.cross(V.UnitY).toJSON(), ['0', '0', '1']);
    assert.deepEqual(new V().normalize().toJSON(), ['0', '0', '0']);
    assert.deepEqual(new V(3, 0, 0).normalize().toJSON(), ['1', '0', '0']);
    assert.deepEqual(new V().lerp(new V(4, 6, 8), '0.25').toJSON(), ['1', '1.5', '2']);
    assert.throws(() => new V().divideScalar(0), RangeError);
    const n = new Robust.Vec(0, 0, 4),
        point = new Robust.Vec(0, 0, 2);
    const plane = new Robust.Plane(point, n);
    assert.equal(plane.signedDistanceTo(new Robust.Vec(1, 3, 5)).toString(), '3');
    assert.deepEqual(plane.projectPoint(new Robust.Vec(1, 3, 5)).toJSON(), ['1', '3', '2']);
    assert.deepEqual(new Robust.Vec(1, 0, 0).cross(new Robust.Vec(0, 1, 0)).toJSON(), [
        '0',
        '0',
        '1',
    ]);
    assert.throws(() => new Robust.Vec(1).dot(new Robust.Vec(1, 2)), RangeError);
    assert.deepEqual(new Robust.Vec(1, 2, 3).copy(new Robust.Vec(4)).toJSON(), ['4']);
});

function cube(x = 0) {
    const vertices = [
        [x, 0, 0],
        [x + 1, 0, 0],
        [x + 1, 1, 0],
        [x, 1, 0],
        [x, 0, 1],
        [x + 1, 0, 1],
        [x + 1, 1, 1],
        [x, 1, 1],
    ].map((p) => new V(...p));
    return new CSG.BSP(
        [
            [0, 3, 2, 1],
            [4, 5, 6, 7],
            [0, 1, 5, 4],
            [3, 7, 6, 2],
            [0, 4, 7, 3],
            [1, 2, 6, 5],
        ].map((face) => new CSG.Polygon(face.map((i) => vertices[i]))),
    );
}
function volume(solid) {
    let sum = 0;
    for (const p of solid.toPolygons())
        for (let i = 1; i + 1 < p.vertices.length; i++)
            sum += p.vertices[0].dot(p.vertices[i].clone().cross(p.vertices[i + 1])).toNumber() / 6;
    return sum;
}
test('CSG closed solids have correct boolean volumes without operand mutation', () => {
    const a = cube(),
        b = cube(0.5),
        snapshot = JSON.stringify([a.toPolygons(), b.toPolygons()]);
    const close = (value, expected) =>
        assert.ok(Math.abs(value - expected) < 1e-10, `${value} != ${expected}`);
    close(volume(a), 1);
    close(volume(a.union(b)), 1.5);
    close(volume(a.intersect(b)), 0.5);
    close(volume(a.sub(b)), 0.5);
    close(volume(a.union(a)), 1);
    close(volume(a.sub(a)), 0);
    close(volume(a.intersect(cube(2))), 0);
    close(volume(a.union(cube(2))), 2);
    close(volume(a.intersect(cube(1))), 0);
    close(volume(a.union(new CSG.BSP())), 1);
    close(volume(new CSG.BSP().union(a)), 1);
    close(volume(a.intersect(new CSG.BSP())), 0);
    assert.equal(JSON.stringify([a.toPolygons(), b.toPolygons()]), snapshot);
    assert.throws(() => new CSG.Polygon([new V(), new V(), new V()]), RangeError);
});
