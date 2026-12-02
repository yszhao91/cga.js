const { test } = require('node:test');
const assert = require('node:assert/strict');
const { v3, KdTree, QuadTree, BTree } = require('@xort/cga');

test('k-d nearest/range queries agree with exhaustive search after edits', () => {
    let seed = 91;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
        return ((seed >>> 0) / 2 ** 32) * 100;
    };
    const points = Array.from({ length: 200 }, () => v3(random(), random(), random()));
    const tree = new KdTree(points);
    assert.equal(tree.find(points[0]).length, 1);
    for (let i = 0; i < 30; i++) {
        const query = v3(random(), random(), random());
        const expected = [...points]
            .sort((a, b) => a.distanceToSquared(query) - b.distanceToSquared(query))
            .slice(0, 5);
        assert.deepEqual(
            tree.nearest(query, 5).map((p) => p.toArray()),
            expected.map((p) => p.toArray()),
        );
    }
    const min = v3(20, 20, 20),
        max = v3(60, 60, 60);
    assert.equal(
        tree.range(min, max).length,
        points.filter(
            (p) => p.x >= 20 && p.x <= 60 && p.y >= 20 && p.y <= 60 && p.z >= 20 && p.z <= 60,
        ).length,
    );
    assert.equal(tree.remove(points[0]), true);
    assert.equal(tree.size, 199);
    const point = v3(-1, -1, -1);
    tree.add(point);
    point.x = 999;
    assert.deepEqual(tree.nearest(v3(-1, -1, -1))[0].toArray(), [-1, -1, -1]);
    assert.deepEqual(new KdTree().nearest(v3()), []);
});

test('binary index supports duplicates, predicates and removal', () => {
    const tree = new BTree();
    for (const value of [4, 1, 3, 3, 2]) tree.add(value);
    assert.deepEqual(tree.find(3), [3, 3]);
    assert.equal(tree.remove(3), true);
    assert.deepEqual(tree.find(3), [3]);
    assert.deepEqual(tree.find(9), []);
    assert.deepEqual(
        tree.find((value) => value < 3),
        [1, 2],
    );
});
test('quadtree ranges and nearest points agree with a planar exhaustive search', () => {
    const points = Array.from({ length: 200 }, (_, i) =>
        v3(Math.sin(i * 17) * 100, Math.cos(i * 23) * 100, 0),
    );
    const tree = new QuadTree(points, 4);
    assert.equal(tree.find(points[0]).length, 1);
    for (const q of [v3(), v3(25, 40, 0), v3(-75, -25, 0)]) {
        const expected = [...points]
            .sort((a, b) => a.distanceToSquared(q) - b.distanceToSquared(q))
            .slice(0, 3);
        assert.deepEqual(
            tree.nearest(q, 3).map((p) => p.toArray()),
            expected.map((p) => p.toArray()),
        );
    }
    const min = v3(-20, -20, 0),
        max = v3(20, 20, 0);
    assert.equal(
        tree.range(min, max).length,
        points.filter((p) => Math.abs(p.x) <= 20 && Math.abs(p.y) <= 20).length,
    );
    assert.equal(tree.remove(points[0]), true);
    assert.equal(tree.size, 199);
    assert.equal(new QuadTree([v3(), v3()], 1).nearest(v3(), 2).length, 2);
});
