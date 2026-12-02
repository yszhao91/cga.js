const { test } = require('node:test');
const assert = require('node:assert/strict');
const c = require('../dist/index.cjs');
const { v3 } = c;
const area = (ring) =>
    Math.abs(
        ring.reduce(
            (s, p, i) =>
                s + p.x * ring[(i + 1) % ring.length].y - ring[(i + 1) % ring.length].x * p.y,
            0,
        ) / 2,
    );
test('square caps extend both endpoints by exactly the stroke radius in every direction', () => {
    for (const angle of [0, 0.4, Math.PI / 2, 2.7, 4.1])
        for (const reverse of [false, true]) {
            const a = v3(7, -4, 0),
                b = a.clone().add(v3(5 * Math.cos(angle), 5 * Math.sin(angle), 0));
            const input = reverse ? [b, a] : [a, b],
                before = JSON.stringify(input);
            const contours = c.offsetPaths(
                [input],
                1,
                v3(0, 0, 1),
                c.JoinType.Miter,
                c.EndType.Square,
            );
            assert.equal(contours.length, 1);
            assert.ok(Math.abs(area(contours[0]) - 14) < 1e-5);
            const axis = b.clone().sub(a).normalize(),
                along = contours[0].map((p) => p.clone().sub(a).dot(axis));
            assert.ok(Math.abs(Math.min(...along) + 1) < 2e-6);
            assert.ok(Math.abs(Math.max(...along) - 6) < 2e-6);
            assert.equal(JSON.stringify(input), before);
        }
});
test('ear triangulation preserves topology and area across twelve orders of model scale', () => {
    for (const scale of [1e-12, 1e-9, 1e-6, 1, 1e6])
        for (const projected of [false, true]) {
            const square = [
                    v3(0, 0, 0),
                    v3(4 * scale, 0, 0),
                    v3(4 * scale, 4 * scale, 0),
                    v3(0, 4 * scale, 0),
                ],
                hole = [
                    v3(scale, scale, 0),
                    v3(2 * scale, scale, 0),
                    v3(2 * scale, 2 * scale, 0),
                    v3(scale, 2 * scale, 0),
                ];
            const points = [...square, ...hole],
                before = JSON.stringify(points),
                indices = c.triangulation(square, [hole], projected ? { feature: 'xy' } : {});
            assert.equal(indices.length, 24);
            let normalizedArea = 0;
            for (let i = 0; i < indices.length; i += 3)
                normalizedArea += area(
                    indices.slice(i, i + 3).map((j) => points[j].clone().divideScalar(scale)),
                );
            assert.ok(Math.abs(normalizedArea - 15) < 1e-8);
            assert.equal(JSON.stringify(points), before);
        }
});
test('self-touching contours are rejected rather than silently producing a partial mesh', () => {
    assert.throws(
        () =>
            c.triangulation([v3(0, 0), v3(2, 0), v3(1, 1), v3(2, 2), v3(0, 2), v3(1, 1)], [], {
                feature: 'xy',
            }),
        RangeError,
    );
});
