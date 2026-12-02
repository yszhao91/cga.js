const { test } = require('node:test');
const assert = require('node:assert/strict');
const c = require('../dist/index.cjs');
const { v3, Plane, Delaunator, Delaunay, Polygon, Polyline } = c;
const close = (a, b, eps = 1e-7) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const area = (ring) =>
    Math.abs(
        ring.reduce((sum, p, i) => {
            const q = ring[(i + 1) % ring.length];
            return sum + p.x * q.y - q.x * p.y;
        }, 0),
    ) / 2;
test('convex hull, degeneracy, normal and unchanged inputs', () => {
    const points = [v3(0, 0, 2), v3(2, 0, 2), v3(2, 2, 2), v3(0, 2, 2), v3(1, 1, 2), v3(0, 0, 2)];
    const before = JSON.stringify(points);
    const hull = c.convexHull(points, v3(0, 0, 1));
    assert.equal(hull.length, 4);
    close(area(hull), 4);
    assert.equal(JSON.stringify(points), before);
    assert.equal(new c.ConvexHull(points).hull.length, 4);
    assert.equal(c.convexHull([]).length, 0);
    assert.equal(c.convexHull([v3(), v3(1, 0, 0), v3(2, 0, 0)]).length, 2);
    assert.throws(() => c.convexHull([...points, v3(1, 1, 3)], v3(0, 0, 1)), RangeError);
});
test('closest pair matches brute force for seeded 3D point clouds', () => {
    let seed = 17;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
        return (seed >>> 0) / 2 ** 32;
    };
    for (let j = 0; j < 20; j++) {
        const points = Array.from({ length: 50 }, () => v3(random(), random(), random()));
        let best = Infinity;
        for (let a = 0; a < points.length; a++)
            for (let b = a + 1; b < points.length; b++)
                best = Math.min(best, points[a].distanceToSquared(points[b]));
        const r = c.closestPair(points);
        close(r.distanceSqr, best);
        close(r.closests[0].distanceToSquared(r.closests[1]), best);
    }
    assert.throws(() => c.closestPair([v3()]), RangeError);
    close(c.closestPair([v3(), v3()]).distance, 0);
});
test('coplanarity uses absolute signed distance without sorting inputs', () => {
    const points = [v3(), v3(1, 0, 0), v3(0, 1, 0)];
    const before = JSON.stringify(points);
    assert.ok(c.isInOnePlane(points));
    assert.equal(JSON.stringify(points), before);
    assert.equal(c.isInOnePlane([...points, v3(0, 0, 1)]), false);
    assert.equal(c.isInOnePlane([...points, v3(0, 0, -1)]), false);
    assert.throws(() => c.recognitionPlane([v3(), v3(1, 0, 0), v3(2, 0, 0)]), RangeError);
    assert.equal(c.pointsCollinear(v3(), v3(1, 1, 1), v3(2, 2, 2)), true);
});
test('projection, reflection, matrix transforms and simplification', () => {
    const points = [v3(1, 2, 3)],
        plane = new Plane(v3(0, 0, 2), -4),
        copy = c.projectOnPlane(points, plane, plane.normal, false);
    close(copy[0].z, 2);
    close(points[0].z, 3);
    close(c.reverseOnPlane(points, plane, false)[0].z, 1);
    close(c.applyMatrix4(points, new c.Mat4().makeTranslation(1, 2, 3), false)[0].z, 6);
    assert.throws(() => c.projectOnPlane(points, plane, v3(1, 0, 0)), RangeError);
    assert.equal(c.simplifyPointList([v3(), v3(0.01, 0, 0), v3(1, 0, 0), v3(2, 0, 0)]).length, 2);
    close(c.Distance.Point2Line_Number(1, 3, 0, 0, 1, 0, 2, 0, 0), 2);
    const closest = c.Distance.Point2Line_Vec3(v3(1, 3, 0), v3(0, 1, 0), v3(2, 0, 0));
    close(closest.x, 1);
    close(closest.y, 1);
});
test('triangulation projects all holes, including vertical planes', () => {
    for (const vertical of [false, true]) {
        const pt = (x, y) => (vertical ? v3(3, x, y) : v3(x, y, 3));
        const outer = [pt(0, 0), pt(4, 0), pt(4, 4), pt(0, 4)],
            hole = [pt(1, 1), pt(1, 2), pt(2, 2), pt(2, 1)],
            before = JSON.stringify([outer, hole]);
        const indices = c.triangulation(outer, [hole], {
                normal: vertical ? v3(1, 0, 0) : v3(0, 0, 1),
            }),
            points = [...outer, ...hole];
        let total = 0;
        for (let i = 0; i < indices.length; i += 3) {
            const [a, b, d] = indices.slice(i, i + 3).map((i) => points[i]);
            total += b.clone().sub(a).cross(d.clone().sub(a)).length() / 2;
        }
        close(total, 15);
        assert.equal(JSON.stringify([outer, hole]), before);
    }
    assert.deepEqual(c.triangulation([]), []);
});
test('Delaunay export, validation, find, halfedges and degenerate inputs', () => {
    assert.throws(() => Delaunator.from([0, 0, 1]), RangeError);
    assert.throws(() => Delaunator.from([NaN, 0]), RangeError);
    assert.equal(Delaunay.from([]).find(0, 0), -1);
    assert.equal(Delaunay.from([2, 3]).find(10, 10), 0);
    const d = Delaunay.from([0, 0, 4, 0, 4, 4, 0, 4, 1, 1]);
    assert.equal(d.find(1, 1), 4);
    assert.equal(d.find(1, 1, 100), 4);
    assert.equal(d.find(NaN, 1), -1);
    for (let i = 0; i < d.halfedges.length; i++)
        if (d.halfedges[i] >= 0) assert.equal(d.halfedges[d.halfedges[i]], i);
    assert.ok([...d.neighbors(4)].length >= 3);
});
test('Voronoi cells are closed, finite and partition the clipping bounds', () => {
    for (const points of [
        [0, 0],
        [0, 0, 4, 0],
        [0, 0, 4, 0, 4, 4, 0, 4, 2, 2],
    ]) {
        const d = Delaunay.from(points),
            v = d.voronoi([-1, -1, 5, 5]),
            cells = [...v.cellPolygons()];
        let sum = 0;
        assert.equal(cells.length, points.length / 2);
        for (const cell of cells) {
            assert.deepEqual(cell[0], cell[cell.length - 1]);
            for (const p of cell) assert.ok(p.every(Number.isFinite));
            sum += area(cell.map((p) => v3(...p)));
        }
        close(sum, 36, 1e-5);
    }
});
test('polygon containment, point distance and miter offset', () => {
    const points = [v3(), v3(4, 0, 0), v3(4, 4, 0), v3(0, 4, 0)],
        polygon = new Polygon(points),
        before = JSON.stringify(points);
    assert.equal(polygon.containsPoint(v3(2, 2, 0)), true);
    assert.equal(polygon.containsPoint(v3(0, 2, 0)), true);
    assert.equal(polygon.containsPoint(v3(5, 2, 0)), false);
    assert.equal(polygon.containsPoint(v3(2, 2, 1)), false);
    close(polygon.distancePoint(v3(2, 2, 3)).distance, 3);
    const offset = polygon.offset(1);
    assert.equal(offset.length, 4);
    close(area(offset.array), 36);
    assert.equal(JSON.stringify(points), before);
});
test('planar boolean intersection, union, difference and xor', () => {
    const a = [v3(), v3(2, 0, 0), v3(2, 2, 0), v3(0, 2, 0)],
        b = a.map((p) => p.clone().add(v3(1, 0, 0)));
    for (const [op, expected] of [
        ['intersection', 2],
        ['union', 6],
        ['difference', 2],
        ['xor', 4],
    ])
        close(
            c.clipPolygons([a], [b], op).reduce((sum, r) => sum + area(r), 0),
            expected,
        );
    const clean = Polyline.CleanPolygon(
        [v3(), v3(1, 0, 0), v3(2, 0, 0), v3(2, 2, 0), v3(0, 2, 0), v3()],
        1e-6,
    );
    assert.equal(clean.length, 4);
    assert.equal(Polyline.SimplifyPolygon([v3(), v3(2, 2, 0), v3(0, 2, 0), v3(2, 0, 0)]).length, 2);
    const paths = Polyline.OffsetPaths([a], 1, c.JoinType.Miter, c.EndType.etClosedPolygon);
    close(area(paths[0]), 16);
    const open = new Polyline([v3(), v3(3, 0, 0)], v3(0, 0, 1)).offset(1, v3(0, 0, 1));
    close(area(open.array), 6);
});
test('volume and Frustum clone', () => {
    const a = v3(),
        b = v3(1, 0, 0),
        d = v3(0, 1, 0),
        e = v3(0, 0, 1);
    close(
        c.calculateVolume([
            [a, d, b],
            [a, b, e],
            [a, e, d],
            [b, d, e],
        ]),
        1 / 6,
    );
    const frustum = new c.Frustum(),
        clone = frustum.clone();
    assert.notEqual(clone.planes[0], frustum.planes[0]);
    clone.planes[0].w = 3;
    assert.equal(frustum.planes[0].w, 0);
});
test('tree containers share add/remove/find contracts across children', () => {
    for (const Tree of [c.Tree, c.BTree, c.PolyTree, c.BSP]) {
        const tree = new Tree(),
            a = { id: 1 },
            b = { id: 2 },
            child = new c.Tree();
        assert.equal(tree.add(a), tree);
        child.add(b);
        tree.children[0] = child;
        assert.deepEqual(
            tree.find((x) => x.id > 0),
            [a, b],
        );
        assert.deepEqual(tree.find(a), [a]);
        assert.equal(tree.remove(b), true);
        assert.equal(tree.remove(b), false);
        assert.equal(tree.remove(a), true);
    }
});
