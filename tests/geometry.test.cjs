const { test } = require('node:test');
const assert = require('node:assert/strict');
const c = require('../dist/index.cjs');
const {
    v3,
    Point,
    Line,
    Ray,
    Segment,
    Plane,
    Triangle,
    Rectangle,
    Circle,
    Disk,
    Sphere,
    Capsule,
    Box,
    distance,
} = c;
const close = (a, b, eps = 1e-8) =>
    assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b)), `${a} != ${b}`);
const vector = (a, b) => {
    close(a.x, b.x);
    close(a.y, b.y);
    close(a.z, b.z);
};
function valid(r, expected) {
    assert.ok(Number.isFinite(r.distance));
    assert.ok(r.distance >= 0);
    assert.equal(r.closests.length, 2);
    assert.equal(r.parameters.length, 2);
    close(r.distance * r.distance, r.distanceSqr);
    close(r.closests[0].distanceToSquared(r.closests[1]), r.distanceSqr);
    if (expected !== undefined) close(r.distance, expected);
}
const primitives = () => [
    new Point(1, 2, 3),
    new Line(v3(0, 0, 0), v3(1, 0, 0)),
    new Ray(v3(), v3(1, 0, 0)),
    new Segment(v3(), v3(1, 0, 0)),
    new Plane(v3(0, 0, 2), -4),
    new Triangle(v3(), v3(1, 0, 0), v3(0, 1, 0)),
    new Rectangle(v3(), v3(1, 0, 0), v3(1, 1, 0), v3(0, 1, 0)),
    new Circle(v3(1, 2, 3), 2, 0, Math.PI * 2, v3(1, 1, 1)),
    new Disk(v3(1, 2, 3), 2, v3(0, 0, 2)),
    new Sphere(v3(1, 2, 3), 2),
    new Capsule(v3(), v3(1, 0, 0), 1),
    new Box(v3(-1, -1, -1), v3(1, 1, 1)),
];
for (const shape of primitives())
    test(`${shape.kind}: interface, ownership and point reciprocity`, () => {
        const clone = shape.clone();
        assert.equal(clone.kind, shape.kind);
        assert.equal(clone.copy(shape), clone);
        const p = v3(7, 8, 9),
            before = JSON.stringify(shape);
        valid(shape.distancePoint(p));
        valid(distance(shape, p));
        close(distance(shape, p).distance, distance(p, shape).distance);
        vector(distance(shape, p).closests[0], distance(p, shape).closests[1]);
        assert.equal(JSON.stringify(shape), before);
        const cloneBefore = JSON.stringify(clone);
        shape.copy(shape.clone());
        assert.equal(JSON.stringify(clone), cloneBefore);
    });
test('clone coordinates are independent and constructors do not normalize inputs', () => {
    for (const shape of primitives()) {
        const copy = shape.clone();
        const before = JSON.stringify(shape);
        if (copy instanceof Point) copy.x += 9;
        else if (copy instanceof Plane) copy.normal.x += 9;
        else if (copy instanceof Box) copy.min.x += 9;
        else if (copy.center && !(copy instanceof Segment) && !(copy instanceof Rectangle))
            copy.center.x += 9;
        else if (copy.origin) copy.origin.x += 9;
        else copy[0].x += 9;
        assert.equal(JSON.stringify(shape), before, shape.kind);
    }
    const direction = v3(5, 0, 0);
    new Ray(v3(), direction);
    vector(direction, v3(5, 0, 0));
});
test('every primitive has a validated plain-data round trip', () => {
    for (const shape of primitives()) {
        const data = JSON.parse(JSON.stringify(shape)),
            copy = c.geometryFromJSON(data);
        assert.equal(copy.kind, shape.kind);
        valid(copy.distancePoint(v3(7, 8, 9)), shape.distancePoint(v3(7, 8, 9)).distance);
        const before = JSON.stringify(shape);
        data.vertices[0]?.splice(0, 1, 99);
        assert.equal(JSON.stringify(shape), before);
    }
    assert.equal(c.geometryFromJSON(JSON.parse(JSON.stringify(new Box()))).isEmpty(), true);
    assert.throws(
        () => c.geometryFromJSON({ kind: 'Sphere', vertices: [[0, 0, 0]], radius: -1 }),
        RangeError,
    );
    assert.throws(() => c.geometryFromJSON({ kind: 'Line', vertices: [[0, 0, 0]] }), RangeError);
    assert.throws(() => c.geometryFromJSON({ kind: 'Unknown', vertices: [] }), RangeError);
});
test('linear domains, non-unit directions, parallel and zero lengths', () => {
    valid(
        new Segment(v3(), v3(1, 0, 0)).distanceSegment(new Segment(v3(0.5, -1, 0), v3(0.5, 1, 0))),
        0,
    );
    valid(new Segment(v3(), v3()).distanceSegment(new Segment(v3(1, 0, 0), v3(2, 0, 0))), 1);
    valid(new Line(v3(), v3(1, 0, 0)).distanceLine(new Line(v3(0, 2, 0), v3(1, 2, 0))), 2);
    valid(new Ray(v3(), v3(1, 0, 0)).distanceRay(new Ray(v3(-2, 0, 0), v3(-1, 0, 0))), 2);
    const ray = new Ray(v3(), v3(1, 0, 0));
    ray.direction.multiplyScalar(3);
    valid(v3(-2, 1, 0).distanceRay(ray), Math.sqrt(5));
    valid(v3(2, 1, 0).distanceRay(ray), 1);
    close(v3(2, 1, 0).distanceRay(ray).parameters[1], 2 / 3);
    const seg = new Segment(v3(1, 2, 3), v3(4, 2, 3));
    seg.offset(2, v3(0, 0, 1));
    vector(seg.center, seg.p0.clone().add(seg.p1).multiplyScalar(0.5));
});
test('endpoint swaps and sheared sphere bounds', () => {
    const segment = new Segment(v3(), v3(2, 0, 0));
    segment.set(segment.p1, segment.p0);
    vector(segment.p0, v3(2, 0, 0));
    vector(segment.p1, v3());
    const line = new Line(v3(), v3(2, 0, 0));
    line.set(line.end, line.origin);
    vector(line.origin, v3(2, 0, 0));
    vector(line.end, v3());
    const matrix = new c.Mat4();
    matrix.elements[4] = 2;
    const sphere = new Sphere(v3(), 1).applyMat4(matrix);
    for (let i = 0; i < 32; i++) {
        const angle = (i / 32) * Math.PI * 2,
            point = v3(Math.cos(angle), Math.sin(angle), 0).applyMat4(matrix);
        assert.ok(sphere.containsPoint(point));
    }
    assert.throws(() => new Sphere(v3(), -1), RangeError);
    assert.throws(() => new Capsule(v3(), v3(), -1), RangeError);
});
test('fixed-arity vertex ownership and live derived properties', () => {
    const segment = new Segment(v3(), v3(2, 0, 0));
    assert.equal(Array.isArray(segment), false);
    assert.equal(segment.push, undefined);
    segment.p1.x = 4;
    close(segment.extent, 4);
    vector(segment.center, v3(2, 0, 0));
    assert.equal([...segment].length, 2);
    const rectangle = new Rectangle(v3(), v3(2, 0, 0), v3(2, 2, 0), v3(0, 2, 0));
    rectangle[1].x = 4;
    close(rectangle.extent[0], 2);
    const vertices = segment.toArray();
    vertices[0].x = 99;
    close(segment.p0.x, 0);
});
test('segment parameters reconstruct witnesses on all linear combinations', () => {
    const segment = new Segment(v3(0, 2, 0), v3(0, 4, 0));
    for (const shape of [
        new Line(v3(), v3(1, 0, 0)),
        new Ray(v3(), v3(1, 0, 0)),
        new Segment(v3(), v3(1, 0, 0)),
        v3(),
    ]) {
        const result = distance(shape, segment);
        valid(result, 2);
        const t = result.parameters[1];
        assert.ok(t >= 0 && t <= 1);
        vector(segment.p0.clone().lerp(segment.p1, t), result.closests[1]);
    }
});
test('plane equation, numeric signed distance and unrestricted intersections', () => {
    const plane = new Plane(v3(0, 0, 2), -4);
    close(plane.signedDistanceToPoint(v3(0, 0, 5)), 3);
    vector(plane.origin, v3(0, 0, 2));
    valid(v3(1, 3, 5).distancePlane(plane), 3);
    vector(v3(1, 3, 5).projectOnPlane(plane), v3(1, 3, 2));
    vector(new Line(v3(), v3(0, 0, 1)).intersectPlane(plane), v3(0, 0, 2));
    assert.equal(new Line(v3(), v3(1, 0, 0)).intersectPlane(plane), undefined);
    assert.equal(new Ray(v3(), v3(0, 0, -1)).intersectPlane(plane), undefined);
    valid(new Segment(v3(0, 0, 3), v3(0, 0, 5)).distancePlane(plane), 1);
    valid(new Segment(v3(), v3(0, 0, 5)).distancePlane(plane), 0);
    valid(plane.distancePlane(new Plane(v3(0, 0, -1), 5)), 3);
    const intersect = plane.distancePlane(new Plane(v3(1, 0, 0), -3));
    valid(intersect, 0);
    close(plane.signedDistanceToPoint(intersect.closests[0]), 0);
    close(intersect.closests[0].x, 3);
});
test('plane splitting preserves area, side and interpolated UVs', () => {
    const plane = new Plane(v3(1, 0, 0), 0),
        triangle = new Triangle(v3(-1, 0, 0), v3(1, 0, 0), v3(0, 2, 0));
    const split = plane.splitTriangle(triangle);
    assert.equal(split.positive.length, 3);
    assert.equal(split.negative.length, 3);
    assert.equal(split.common.length, 2);
    assert.ok(split.positive.every((p) => p.x >= 0));
    assert.ok(split.negative.every((p) => p.x <= 0));
    const mesh = {
        position: [-1, 0, 0, 1, 0, 0, 0, 2, 0],
        index: [0, 1, 2],
        uv: [0, 0, 1, 0, 0.5, 1],
    };
    const result = Plane.splitGeometry(plane, mesh);
    let area = 0;
    for (const part of [result.positive, result.negative]) {
        assert.equal(part.uv.length, 6);
        const p = part.position;
        area +=
            v3(...p.slice(3, 6))
                .sub(v3(...p.slice(0, 3)))
                .cross(v3(...p.slice(6, 9)).sub(v3(...p.slice(0, 3))))
                .length() / 2;
    }
    close(area, 2);
    assert.ok(result.positive.uv.some((x) => x === 0.5));
    assert.equal(plane.intersectSegmentLw([v3(1, 0, 0), v3(2, 0, 0)]), null);
    assert.equal(plane.intersectSegmentLw([v3(), v3(0, 1, 0)]).length, 2);
});
test('triangles: face interior, edges, degenerate and barycentric witnesses', () => {
    const triangle = new Triangle(v3(), v3(2, 0, 0), v3(0, 2, 0));
    for (const [point, expected] of [
        [v3(0.5, 0.5, 3), 3],
        [v3(3, 0, 0), 1],
        [v3(-1, -1, 0), Math.sqrt(2)],
    ]) {
        const r = point.distanceTriangle(triangle);
        valid(r, expected);
        const weights = r.triangleParameters;
        close(
            weights.reduce((a, b) => a + b),
            1,
        );
        vector(
            v3()
                .add(triangle[0].clone().multiplyScalar(weights[0]))
                .add(triangle[1].clone().multiplyScalar(weights[1]))
                .add(triangle[2].clone().multiplyScalar(weights[2])),
            r.closests[1],
        );
    }
    for (const shape of [
        new Line(v3(0.5, 0.5, 3), v3(0.5, 0.5, 4)),
        new Ray(v3(0.5, 0.5, 3), v3(0, 0, -1)),
        new Segment(v3(0.5, 0.5, -1), v3(0.5, 0.5, 1)),
    ])
        valid(distance(shape, triangle), 0);
    valid(new Ray(v3(0.5, 0.5, 3), v3(0, 0, 1)).distanceTriangle(triangle), 3);
    valid(v3(1, 1, 0).distanceTriangle(new Triangle(v3(), v3(2, 0, 0), v3(1, 0, 0))), 1);
    valid(
        triangle.distanceTriangle(new Triangle(v3(0.2, 0.2, 0), v3(0.3, 0.2, 0), v3(0.2, 0.3, 0))),
        0,
    );
    valid(triangle.distanceTriangle(new Triangle(v3(0, 0, 3), v3(2, 0, 3), v3(0, 2, 3))), 3);
});
test('rectangle queries are repeatable and do not change axes', () => {
    const r = new Rectangle(v3(), v3(2, 0, 0), v3(2, 2, 0), v3(0, 2, 0)),
        before = JSON.stringify(r);
    for (let i = 0; i < 4; i++) valid(v3(1, 1, 3).distanceRectangle(r), 3);
    assert.equal(JSON.stringify(r), before);
    assert.equal(r.map((x) => x.x).length, 4);
    assert.equal(new Segment(v3(), v3(1, 0, 0)).map((x) => x.x).length, 2);
});
test('round solids: interior, translated witnesses and transformations', () => {
    const sphere = new Sphere(v3(10, 0, 0), 2),
        capsule = new Capsule(v3(10, -1, 0), v3(10, 1, 0), 2);
    for (const shape of [sphere, capsule]) {
        valid(distance(v3(15, 0, 0), shape), 3);
        vector(distance(v3(15, 0, 0), shape).closests[1], v3(12, 0, 0));
        valid(distance(v3(10, 0, 0), shape), 0);
        assert.equal(distance(v3(10, 0, 0), shape).interior, true);
    }
    valid(sphere.distanceSphere(new Sphere(v3(15, 0, 0), 1)), 2);
    valid(sphere.distanceSphere(new Sphere(v3(10, 0, 0), 1)), 0);
    valid(capsule.distanceCapsule(new Capsule(v3(15, -1, 0), v3(15, 1, 0), 1)), 2);
    const transformed = sphere.clone().applyMat4(new c.Mat4().makeScale(2, 3, 4));
    close(transformed.radius, 8);
    vector(transformed.center, v3(20, 0, 0));
});
test('circle normal axis and disk projections', () => {
    const circle = new Circle(v3(3, 4, 5), 2, 0, Math.PI * 2, v3(1, 1, 1));
    const point = circle.center.clone().add(circle.normal.clone().multiplyScalar(3));
    const r = point.distanceCircle(circle);
    valid(r, Math.sqrt(13));
    close(r.closests[1].distanceTo(circle.center), 2);
    close(r.closests[1].clone().sub(circle.center).dot(circle.normal), 0);
    const disk = new Disk(v3(3, 4, 5), 2, v3(0, 0, 3));
    valid(v3(3, 4, 8).distanceDisk(disk), 3);
    valid(v3(6, 4, 9).distanceDisk(disk), Math.sqrt(17));
    assert.throws(() => new Circle().setFrom3Points(v3(), v3(1, 0, 0), v3(2, 0, 0)), RangeError);
    vector(new Circle().setFrom3Points(v3(1, 0, 0), v3(0, 1, 0), v3(-1, 0, 0)).center, v3());
});
test('box closest points and piecewise linear distances', () => {
    const box = new Box(v3(-1, -1, -1), v3(1, 1, 1));
    vector(box.center, v3());
    valid(box.distancePoint(v3(2, 3, 4)), Math.sqrt(14));
    valid(box.distanceBox(new Box(v3(3, 0, 0), v3(4, 1, 1))), 2);
    valid(new Line(v3(3, 3, 0), v3(4, 2, 0)).distanceBox(box), Math.sqrt(8));
    valid(new Ray(v3(3, 0, 0), v3(1, 0, 0)).distanceBox(box), 2);
    valid(new Segment(v3(-2, 0, 0), v3(2, 0, 0)).distanceBox(box), 0);
    valid(box.distanceSphere(new Sphere(v3(4, 0, 0), 1)), 2);
    valid(box.distancePlane(new Plane(v3(1, 0, 0), -3)), 2);
    valid(box.distanceTriangle(new Triangle(v3(0, 0, 3), v3(0.5, 0, 3), v3(0, 0.5, 3))), 2);
    assert.throws(() => new Box().distancePoint(v3()), RangeError);
});
test('all bounded/unbounded core pairs are reciprocal with complete results', () => {
    const shapes = primitives().filter((x) => !['Circle', 'Disk'].includes(x.kind));
    for (const a of shapes)
        for (const b of shapes) {
            const before = JSON.stringify([a, b]),
                r = distance(a, b),
                s = distance(b, a);
            valid(r);
            valid(s);
            close(r.distance, s.distance);
            assert.equal(JSON.stringify([a, b]), before, `${a.kind}/${b.kind}`);
        }
});
test('polyline minimum, singleton and invalid empty input', () => {
    const points = [v3(0, 10, 0), v3(10, 10, 0), v3(10, 1, 0)],
        line = new Line(v3(), v3(1, 0, 0));
    const r = line.distancePolyline(points);
    valid(r, 1);
    assert.equal(r.segmentIndex, 1);
    valid(v3().distancePolyline([v3(1, 0, 0)]), 1);
    assert.throws(() => line.distancePolyline([]), RangeError);
    const poly = new c.Polyline(points);
    valid(line.distancePolyline(poly), 1);
    assert.equal(new c.Polygon().length, 0);
});
test('overlapping segments return both endpoints', () => {
    const r = new Segment(v3(), v3(3, 0, 0)).intersectSegment(
        new Segment(v3(1, 0, 0), v3(4, 0, 0)),
    );
    assert.equal(r.colinear, true);
    assert.equal(r.intersected, true);
    assert.equal(r.points.length, 2);
    vector(r.points[0], v3(1, 0, 0));
    vector(r.points[1], v3(3, 0, 0));
});
test('seeded segment distance against independent endpoint/interior oracle', () => {
    let seed = 42;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
        return ((seed >>> 0) / 2 ** 32) * 20 - 10;
    };
    for (let i = 0; i < 500; i++) {
        const p = v3(random(), random(), random()),
            q = v3(random(), random(), random()),
            u = v3(random(), random(), random()),
            v = v3(random(), random(), random());
        const a = new Segment(p, p.clone().add(u)),
            b = new Segment(q, q.clone().add(v)),
            r = a.distanceSegment(b);
        valid(r);
        const w = p.clone().sub(q),
            aa = u.dot(u),
            bb = u.dot(v),
            cc = v.dot(v),
            dd = u.dot(w),
            ee = v.dot(w),
            det = aa * cc - bb * bb;
        let expected = Math.min(
            p.distanceSegment(b).distanceSqr,
            a.p1.distanceSegment(b).distanceSqr,
            q.distanceSegment(a).distanceSqr,
            b.p1.distanceSegment(a).distanceSqr,
        );
        if (det > 0) {
            const s = (bb * ee - cc * dd) / det,
                t = (aa * ee - bb * dd) / det;
            if (s >= 0 && s <= 1 && t >= 0 && t <= 1)
                expected = Math.min(
                    expected,
                    p
                        .clone()
                        .add(u.clone().multiplyScalar(s))
                        .distanceToSquared(q.clone().add(v.clone().multiplyScalar(t))),
                );
        }
        close(r.distanceSqr, expected);
        const movedA = new Segment(a.p0.clone().add(v3(7, -4, 2)), a.p1.clone().add(v3(7, -4, 2))),
            movedB = new Segment(b.p0.clone().add(v3(7, -4, 2)), b.p1.clone().add(v3(7, -4, 2)));
        close(movedA.distanceSegment(movedB).distance, r.distance);
    }
});
