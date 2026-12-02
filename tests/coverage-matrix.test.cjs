const { test } = require('node:test'),
    assert = require('node:assert/strict'),
    c = require('../dist/index.cjs');
const { v3 } = c;
test('all 15 geometry kinds support the shared pair contract and owned round trips', () => {
    const outer = [v3(-2, -2, 0), v3(2, -2, 0), v3(2, 2, 0), v3(-2, 2, 0)],
        hole = [v3(-0.5, -0.5, 0), v3(0.5, -0.5, 0), v3(0.5, 0.5, 0), v3(-0.5, 0.5, 0)];
    const shapes = [
        v3(3, 4, 5),
        new c.Line(v3(3, 2, 4), v3(4, 1, 4)),
        new c.Ray(v3(2, 0, 3), v3(1, 0, 0)),
        new c.Segment(v3(-1, 0, 2), v3(2, 1, 3)),
        new c.Plane(v3(0, 0, 2), -8),
        new c.Triangle(v3(2, 0, 2), v3(3, 0, 2), v3(2, 1, 2)),
        new c.Rectangle(v3(1, 0, 1), v3(2, 0, 1), v3(2, 1, 1), v3(1, 1, 1)),
        new c.Circle(v3(), 1, 0, Math.PI * 1.3, v3(0, 0, 1)),
        new c.Disk(v3(3, 2, 3), 1, v3(0, 1, 1)),
        new c.Sphere(v3(2, 3, 1), 0.5),
        new c.Capsule(v3(1, 1, 1), v3(1, 2, 2), 0.2),
        new c.Box(v3(4, 2, 1), v3(5, 3, 2)),
        new c.Polyline([v3(0, 1, 2), v3(1, 1, 2), v3(2, 0, 3)]),
        new c.Polygon(outer),
        new c.Shape(outer, [hole]),
    ];
    const snapshot = JSON.stringify(shapes),
        epsilon = 2e-6;
    for (const a of shapes) {
        const restored = c.geometryFromJSON(JSON.parse(JSON.stringify(a)));
        assert.equal(restored.kind, a.kind);
        const rounded = (value) =>
            JSON.parse(
                JSON.stringify(value, (_, x) =>
                    typeof x === 'number' ? Number(x.toPrecision(12)) : x,
                ),
            );
        assert.deepEqual(rounded(restored.toJSON()), rounded(a.toJSON()));
        for (const b of shapes) {
            const r = a.queryDistance(b),
                reverse = b.queryDistance(a),
                name = `${a.kind}/${b.kind}`;
            assert.ok(Number.isFinite(r.distance) && r.distance >= 0, name);
            assert.equal(r.closests.length, 2);
            assert.equal(r.parameters.length, 2);
            assert.ok(Math.abs(r.distance - reverse.distance) < epsilon, name + ' reciprocal');
            assert.ok(
                Math.abs(r.closests[0].distanceTo(r.closests[1]) - r.distance) < epsilon,
                name + ' witness distance',
            );
            assert.ok(a.distancePoint(r.closests[0]).distance < epsilon, name + ' first witness');
            assert.ok(b.distancePoint(r.closests[1]).distance < epsilon, name + ' second witness');
        }
    }
    assert.equal(JSON.stringify(shapes), snapshot);
    assert.equal(shapes.at(-1).containsPoint(v3(0.5, 0, 0)), true);
});
test('linear-to-arc minimization is no worse than an independent dense angular oracle', () => {
    let seed = 7;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 2 ** 32;
    };
    for (let run = 0; run < 40; run++) {
        const circle = new c.Circle(
                v3(random(), random(), random()),
                0.1 + random() * 2,
                random() * 2 - 1,
                (random() - 0.5) * Math.PI * 2,
                v3(random(), random(), random()),
            ),
            segment = new c.Segment(
                v3(random() * 4 - 2, random() * 4 - 2, random() * 4 - 2),
                v3(random() * 4 - 2, random() * 4 - 2, random() * 4 - 2),
            );
        let sample = Infinity;
        for (let i = 0; i <= 1024; i++)
            sample = Math.min(
                sample,
                circle
                    .pointAt(circle.startAngle + (circle.lengthAngle * i) / 1024)
                    .distanceSegment(segment).distance,
            );
        const actual = c.distance(circle, segment).distance;
        assert.ok(actual <= sample + 1e-8, `${actual} > ${sample}`);
        assert.ok(sample - actual <= (circle.radius * Math.abs(circle.lengthAngle)) / 1024 + 1e-8);
    }
});
