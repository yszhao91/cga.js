const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Path, Curve, convexHull3D, closestPair, BufferGeometry, v3 } = require('../dist/index.cjs');
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
test('path mileage, node interpolation, edits and transforms stay coherent', () => {
    const single = new Path([v3(2, 3, 4)], false, true);
    assert.ok(single.getPointByDistancePure(0).equals(v3(2, 3, 4)));
    assert.equal(single.getPointByDistancePure(1), null);
    assert.equal(new Path().getPointByDistancePure(0), null);
    const path = new Path([v3(), v3(1, 0, 0), v3(1, 1, 0)], false, true);
    assert.ok(path.getPointByDistancePure(1).equals(v3(1, 0, 0)));
    close(path.tlen, 2);
    path.closed = true;
    close(path.tlen, 2 + Math.SQRT2);
    close(path.getPointByDistancePure(path.tlen).length(), 0);
    path.scale(2, 2, 2);
    close(path.tlen, 4 + 2 * Math.SQRT2);
    assert.equal(path.clone().closed, true);
    path.closed = false;
    close(path.splitAverage(4).length, 5);
    close(path.splitByFromToDistance(1, 3).tlen, 2);
    path.add(v3(4, 2, 0));
    close(path.tlen, 6);
    path.pop();
    close(path.tlen, 4);
    const duplicate = new Path([v3(), v3(), v3(1, 0, 0)]);
    close(duplicate.getPointByDistancePure(0.5).x, 0.5);
    assert.deepEqual(Path.getPerMileages([], true), []);
    assert.deepEqual(Path.getPerMileages([v3(), v3()], true), [0, 0]);
    const controls = [v3(), v3(1, 1, 0), v3(2, 0, 0)];
    assert.ok(Curve.cutmull(controls, 0).equals(controls[0]));
    assert.ok(Curve.catmullRom(controls, 1).equals(controls[2]));
    assert.ok(Curve.catmullRom(controls, 0.5).equals(controls[1]));
    assert.ok(
        Curve.sample([v3(), v3(), v3(1, 0, 0)]).every((p) =>
            [p.x, p.y, p.z].every(Number.isFinite),
        ),
    );
    const geometry = new BufferGeometry();
    geometry.userData = { nested: { value: 1 } };
    const clone = geometry.clone();
    clone.userData.nested.value = 2;
    assert.equal(geometry.userData.nested.value, 1);
});
test('3D hull is outward, closed, excludes interior points and reports degeneracy', () => {
    const cube = [];
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) cube.push(v3(x, y, z));
    const hull = convexHull3D([...cube, v3(0.5, 0.5, 0.5), cube[0]]);
    assert.equal(hull.dimension, 3);
    assert.equal(hull.vertices.length, 8);
    let volume = 0;
    const edges = new Map();
    for (const face of hull.faces) {
        const [a, b, c] = face.map((i) => hull.vertices[i]),
            n = b.clone().sub(a).cross(c.clone().sub(a));
        assert.ok(n.dot(v3(0.5, 0.5, 0.5).sub(a)) < 0);
        volume += a.dot(b.clone().cross(c)) / 6;
        for (let i = 0; i < 3; i++) {
            const key = [face[i], face[(i + 1) % 3]].sort().join(',');
            edges.set(key, (edges.get(key) || 0) + 1);
        }
    }
    close(volume, 1);
    assert.ok([...edges.values()].every((count) => count === 2));
    assert.equal(convexHull3D([v3(), v3(1, 1, 1), v3(2, 2, 2)]).dimension, 1);
    assert.equal(convexHull3D([v3(), v3(1, 0, 0), v3(1, 1, 0), v3(0, 1, 0)]).dimension, 2);
});
test('closest pair matches exhaustive search for deterministic random 3D inputs', () => {
    let seed = 321;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 2 ** 32;
    };
    for (let run = 0; run < 20; run++) {
        const points = Array.from({ length: 90 }, () => v3(random(), random(), random()));
        let best = Infinity;
        for (let i = 0; i < points.length; i++)
            for (let j = 0; j < i; j++) best = Math.min(best, points[i].distanceTo(points[j]));
        close(closestPair(points).distance, best);
    }
});
