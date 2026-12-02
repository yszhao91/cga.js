const { test } = require('node:test');
const assert = require('node:assert/strict');
const c = require('../dist/index.cjs');
const { v3 } = c;
const area = (r) =>
    r.reduce((s, p, i) => s + p.x * r[(i + 1) % r.length].y - r[(i + 1) % r.length].x * p.y, 0) / 2;
const filledArea = (rings) => Math.abs(rings.reduce((s, r) => s + area(r), 0));
const square = (x, y, w, h = w) => [
    v3(x, y, 0),
    v3(x + w, y, 0),
    v3(x + w, y + h, 0),
    v3(x, y + h, 0),
];
const close = (a, b, e = 1e-5) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b}`);
test('native clipping: analytic randomized rectangles, coincident edges, touching and empty inputs', () => {
    let seed = 47;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    for (let i = 0; i < 120; i++) {
        const x = Math.round(rand() * 8 - 4),
            y = Math.round(rand() * 8 - 4),
            w = 1 + Math.round(rand() * 4),
            h = 1 + Math.round(rand() * 4),
            a = square(0, 0, 4),
            b = square(x, y, w, h);
        const common =
            Math.max(0, Math.min(4, x + w) - Math.max(0, x)) *
            Math.max(0, Math.min(4, y + h) - Math.max(0, y));
        const expected = {
            intersection: common,
            union: 16 + w * h - common,
            difference: 16 - common,
            xor: 16 + w * h - 2 * common,
        };
        for (const op of Object.keys(expected))
            close(filledArea(c.clipPolygons([a], [b], op, v3(0, 0, 1))), expected[op]);
    }
    assert.deepEqual(c.clipPolygons([], []), []);
    assert.throws(() => c.clipPolygons([], [], 'bad'), RangeError);
});
test('native clipping agrees with 1200 stored independent reference areas for concave contours', () => {
    const reference = require('./fixtures/polygon-reference.json');
    let seed = reference.seed;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    const polygon = (cx, cy) =>
        Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2,
                r = 0.5 + rand() * 2;
            return v3(
                Math.round((cx + r * Math.cos(a)) * 10000) / 10000,
                Math.round((cy + r * Math.sin(a)) * 10000) / 10000,
                0,
            );
        });
    for (let i = 0; i < reference.count; i++) {
        const a = polygon(0, 0),
            b = polygon(rand() * 3 - 1.5, rand() * 3 - 1.5);
        reference.operations.forEach((op, j) =>
            close(
                filledArea(c.clipPolygons([a], [b], op, v3(0, 0, 1))),
                reference.areas[i][j],
                3e-5,
            ),
        );
    }
});
test('native clipping: holes, self intersection, nested islands and inclined projection', () => {
    const outer = square(-3, -3, 6),
        hole = square(-1, -1, 2),
        clip = square(-2, -2, 4);
    close(filledArea(c.clipPolygons([outer, hole], [clip], 'intersection', v3(0, 0, 1))), 12);
    const bow = [v3(-2, -2, 0), v3(2, 2, 0), v3(-2, 2, 0), v3(2, -2, 0)];
    close(filledArea(c.simplifyPolygon(bow, v3(0, 0, 1))), 8);
    const q = c.quat().setFromAxisAngle(v3(1, 0, 0), 0.8),
        normal = v3(0, 0, 1).applyQuat(q);
    const output = c.clipPolygons(
        [c.applyQuat(outer, q, false)],
        [c.applyQuat(clip, q, false)],
        'intersection',
        normal,
    );
    const restored = output.map((r) => c.applyQuat(r, q.clone().invert(), false));
    close(filledArea(restored), 16);
});
test('native triangulation: multiple holes, concavity, reversed and closed rings preserve area and source indices', () => {
    for (const reverse of [false, true]) {
        const outer = [...square(-5, -5, 10), v3(-5, -5, 0)],
            holes = [square(-3, -1, 2), square(1, 1, 2)];
        if (reverse) {
            outer.reverse();
            holes.forEach((h) => h.reverse());
        }
        const before = JSON.stringify([outer, holes]),
            vertices = [...outer, ...holes.flat()],
            indices = c.triangulation(outer, holes);
        let total = 0;
        for (let i = 0; i < indices.length; i += 3) {
            const triangle = indices.slice(i, i + 3).map((j) => vertices[j]);
            assert.equal(triangle.length, 3);
            total += Math.abs(area(triangle));
            const center = triangle.reduce((s, p) => s.add(p), v3()).divideScalar(3);
            assert.ok(!holes.some((h) => new c.Polygon(h).containsPoint(center)));
        }
        close(total, 92);
        assert.equal(JSON.stringify([outer, holes]), before);
    }
    const concave = [v3(0, 0), v3(4, 0), v3(4, 1), v3(1, 1), v3(1, 4), v3(0, 4)];
    const ids = c.triangulation(concave);
    let total = 0;
    for (let i = 0; i < ids.length; i += 3)
        total += Math.abs(area(ids.slice(i, i + 3).map((j) => concave[j])));
    close(total, 7);
});
test('native offsets: erosion collapse, holes, all joins and open caps', () => {
    const a = square(-2, -2, 4);
    close(filledArea(c.offsetPaths([a], 1, v3(0, 0, 1), 2, 4)), 36);
    close(filledArea(c.offsetPaths([a], -1, v3(0, 0, 1), 2, 4)), 4);
    assert.deepEqual(c.offsetPaths([a], -3, v3(0, 0, 1), 2, 4), []);
    for (const join of [0, 1, 2])
        for (const end of [0, 1, 2, 3, 4, 5, 6]) {
            const result = c.offsetPaths(
                [end === 4 ? a : [v3(-2, 0, 0), v3(0, 1, 0), v3(2, 0, 0)]],
                0.4,
                v3(0, 0, 1),
                join,
                end,
            );
            assert.ok(result.length > 0, `${join}/${end}`);
            assert.ok(result.flat().every((p) => p.toArray().every(Number.isFinite)));
        }
    const result = c.offsetPaths([square(-3, -3, 6), square(-1, -1, 2)], 0.5, v3(0, 0, 1), 2, 4);
    close(filledArea(result), 48);
});
test('frustum perspective and translated cameras clip against all six planes without input mutation', () => {
    const f = new c.Frustum().setFromPerspective(
        v3(10, 0, 2),
        v3(10, 0, 0),
        v3(0, 1, 0),
        Math.PI / 2,
        1,
        1,
        5,
    );
    assert.ok(f.containsPoint(v3(10, 0, 0)));
    assert.ok(!f.containsPoint(v3(10, 0, 1.5)));
    assert.ok(!f.containsPoint(v3(10, 0, -4)));
    assert.ok(!f.containsPoint(v3(13, 0, 0)));
    const input = [v3(0, 0, 0), v3(20, 0, 0)],
        before = JSON.stringify(input),
        hit = f.intersectSegment(input);
    close(hit[0].x, 8);
    close(hit[1].x, 12);
    assert.equal(f.intersectSegment([v3(0, 8, 0), v3(20, 8, 0)]), null);
    f.simpleIntersectVS(input);
    assert.equal(JSON.stringify(input), before);
    assert.throws(() => f.setFromPerspective(v3(), v3(), v3(0, 1, 0), 1, 1, 1, 10), RangeError);
});
test('scalar, packed vector and color regressions exposed by executable examples', () => {
    assert.equal(c.isPowerOfTwo(2 ** 40), true);
    assert.equal(c.isPowerOfTwo(2 ** 32 + 1), false);
    const vector2 = [1, 0],
        vector4 = [1, 0, 0, 7];
    const q = c.quat().setFromAxisAngle(v3(0, 0, 1), Math.PI / 2);
    c.vecs.applyQuat(vector2, q, 2);
    c.vecs.applyQuat(vector4, q, 4);
    close(vector2[0], 0);
    close(vector2[1], 1);
    assert.equal(vector4[3], 7);
    assert.deepEqual(
        c.classify([1, 2, 3, 4], (a, b) => a % 2 === b % 2),
        [
            [1, 3],
            [2, 4],
        ],
    );
    assert.deepEqual(
        c.classify([], () => true),
        [],
    );
    assert.deepEqual(c.vecs.verctorToNumbers([c.v4(1, 2, 3, 4)]), [1, 2, 3, 4]);
    assert.deepEqual(c.vecs.verctorToNumbers([]), []);
    assert.deepEqual(c.vecs.add(1, 2, 3, 4), [4, 6]);
    assert.deepEqual(c.vecs.sub(1, 2, 3, 4), [-2, -2]);
    assert.deepEqual(c.vecs.mul(1, 2, 3, 4), [3, 8]);
    assert.deepEqual(c.vecs.unique([1, 2, 1, 2, 3, 4], 2), [1, 2, 3, 4]);
    assert.deepEqual(c.vecs.getVecAt([1, 2, 3, 4], 1, 2), [3, 4]);
    const packed = [1, 2, 5, 6];
    c.vecs.insertAt(packed, 1, 3, 4);
    assert.deepEqual(packed, [1, 2, 3, 4, 5, 6]);
    assert.equal(c.toFixed(1.2345, 2), 1.23);
    assert.deepEqual(c.toFixedAry([[1.2345]], 2), [[1.23]]);
    assert.throws(() => c.toFixed(1, 0.1), RangeError);
    const blue = new c.Color(0, 0, 1);
    assert.equal(blue.b, 1);
    assert.equal(blue.clone().getHex(), 0x0000ff);
    assert.equal(
        blue
            .clone()
            .lerp(new c.Color(1, 0, 0), 0.5)
            .getHexCssString(),
        '#800080',
    );
});
test('concave polygon and box keep reciprocal witnesses and compound barycentric parameters', () => {
    const polygon = new c.Polygon(
            [v3(-2, -1, 0), v3(2, -1, 0), v3(2, 1, 0), v3(0, 0, 0), v3(-2, 1, 0)],
            v3(0, 0, 1),
        ),
        box = new c.Box(v3(-1, -1, -1), v3(1, 1, 1));
    const result = c.distance(polygon, box),
        reverse = c.distance(box, polygon);
    close(result.distance, 0);
    close(reverse.distance, 0);
    assert.equal(result.parameters[0].length, 4);
    close(result.closests[0].distanceTo(reverse.closests[1]), 0);
});
test('Voronoi random sites allocate every triangle circumcenter and partition bounds', () => {
    let seed = 73;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    for (const count of [14, 40, 100]) {
        const points = Array.from({ length: count * 2 }, () => rand() * 6 - 3),
            v = c.Delaunay.from(points).voronoi([-4, -4, 4, 4]),
            cells = [...v.cellPolygons()];
        assert.equal(cells.length, count);
        assert.ok(cells.flat(2).every(Number.isFinite));
        close(
            cells.reduce((s, r) => s + Math.abs(area(r.map((p) => v3(...p, 0)))), 0),
            64,
        );
    }
});
