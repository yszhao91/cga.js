const { test } = require('node:test');
const assert = require('node:assert/strict');
const c = require('../dist/index.cjs'),
    { v3, Circle, Disk, distance } = c;
const close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);
test('circle, signed arcs and disk queries cover all primitive combinations symmetrically', () => {
    const circle = new Circle(v3(), 1, 0, Math.PI * 2, v3(0, 0, 1)),
        disk = new Disk(v3(), 1, v3(0, 0, 1));
    const shapes = [
        v3(3, 2, 4),
        new c.Line(v3(3, 0, 4), v3(4, 1, 4)),
        new c.Ray(v3(3, 2, 4), v3(1, 0, 0)),
        new c.Segment(v3(2, 0, 4), v3(3, 1, 4)),
        new c.Plane(v3(0, 0, 2), -8),
        new c.Triangle(v3(2, 0, 4), v3(3, 0, 4), v3(2, 1, 4)),
        new c.Rectangle(v3(2, 0, 4), v3(3, 0, 4), v3(3, 1, 4), v3(2, 1, 4)),
        new Circle(v3(3, 2, 4), 2, 0, Math.PI * 2, v3(0, 1, 1)),
        new Disk(v3(3, 2, 4), 2, v3(0, 1, 1)),
        new c.Sphere(v3(3, 2, 4), 1),
        new c.Capsule(v3(3, 2, 4), v3(3, 3, 4), 1),
        new c.Box(v3(2, 2, 4), v3(3, 3, 5)),
        new c.Polyline([v3(2, 0, 4), v3(3, 1, 4)]),
        new c.Polygon([v3(2, 0, 4), v3(3, 0, 4), v3(2, 1, 4)]),
    ];
    for (const a of [circle, disk])
        for (const b of shapes) {
            const r = distance(a, b),
                reverse = distance(b, a);
            assert.ok(Number.isFinite(r.distance), `${a.kind}/${b.kind}`);
            close(r.distance, reverse.distance);
            close(r.closests[0].distanceTo(r.closests[1]), r.distance);
            assert.ok(a.distancePoint(r.closests[0]).distance < 1e-6);
            assert.ok(
                b.distancePoint(r.closests[1]).distance < 1e-6,
                `${a.kind}/${b.kind} witness`,
            );
        }
    const arc = new Circle(v3(), 1, 0, Math.PI / 2, v3(0, 0, 1));
    close(arc.distancePoint(v3(-1, 0, 0)).distance, Math.SQRT2);
    close(arc.distancePoint(v3(1, 0, 0)).distance, 0);
    const clockwise = new Circle(v3(), 1, 0, -Math.PI / 2, v3(0, 0, 1));
    close(clockwise.distancePoint(v3(0, -1, 0)).distance, 0);
    for (const p of Circle.toVecs(v3(), 2, 0, Math.PI * 2, v3(1, 1, 1), 20)) {
        close(p.length(), 2);
        close(p.dot(v3(1, 1, 1)), 0);
    }
});
test('curved analytical and tangent cases return correct witnesses', () => {
    const circle = new Circle(v3(), 1, 0, Math.PI * 2, v3(0, 0, 1)),
        disk = new Disk(v3(), 1, v3(0, 0, 1));
    close(distance(circle, new c.Line(v3(-2, 1, 0), v3(2, 1, 0))).distance, 0);
    close(distance(circle, new c.Line(v3(0, 0, 0), v3(0, 0, 1))).distance, 1);
    close(distance(circle, new c.Segment(v3(-0.1, 0, 0), v3(0.1, 0, 0))).distance, 0.9);
    close(distance(circle, new Circle(v3(), 2, 0, Math.PI * 2, v3(0, 0, 1))).distance, 1);
    close(distance(disk, new Disk(v3(0, 0, 3), 2, v3(0, 0, 1))).distance, 3);
    close(distance(disk, new c.Line(v3(-2, 0, 0), v3(2, 0, 0))).distance, 0);
    close(distance(circle, new c.Plane(v3(1, 0, 0), -1)).distance, 0);
    close(distance(circle, new c.Plane(v3(0, 0, 1), -4)).distance, 4);
    close(distance(disk, new c.Plane(v3(1, 0, 0), -0.5)).distance, 0);
});
