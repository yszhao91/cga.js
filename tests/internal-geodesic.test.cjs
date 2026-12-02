const { test } = require('node:test');
const assert = require('node:assert/strict');
const { GIS } = require('../dist/index.cjs');
const { rows } = require('./fixtures/geodesic-reference.json');
const { Cartographic: C, EllipsoidGeodesic: G, Ellipsoid: E } = GIS;
const close = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} != ${b} (tolerance ${e})`);
const angle = (a, b, e = 2e-12) => close(Math.atan2(Math.sin(a - b), Math.cos(a - b)), 0, e);
test('internal geodesics match 20 published Karney inverse/direct reference vectors', () => {
    for (const [lat1, lon1, azi1, lat2, lon2, azi2, distance] of rows) {
        const line = new G(undefined, C.fromDegrees(lon1, lat1), C.fromDegrees(lon2, lat2));
        close(line.surfaceDistance, distance, 1e-7);
        angle(line.startHeading, (azi1 * Math.PI) / 180);
        angle(line.endHeading, (azi2 * Math.PI) / 180);
        const point = line.interpolateUsingSurfaceDistance(distance);
        close(point.latitude, (lat2 * Math.PI) / 180, 2e-12);
        angle(point.longitude, (lon2 * Math.PI) / 180);
    }
});
test('antipodes, nearly antipodal points, poles, signed and extended paths stay finite', () => {
    const endpoints = [
        [
            [0, 0],
            [180, 0],
        ],
        [
            [30, 90],
            [-120, -90],
        ],
        [
            [0, 0],
            [179.999999, 0.000001],
        ],
        [
            [179, 60],
            [-179, 60],
        ],
        [
            [12, -89.9999],
            [160, 89.9999],
        ],
    ];
    for (const [a, b] of endpoints) {
        const line = new G(undefined, C.fromDegrees(...a), C.fromDegrees(...b));
        assert.ok(
            [line.surfaceDistance, line.startHeading, line.endHeading].every(Number.isFinite),
        );
        const end = line.interpolateUsingFraction(1);
        close(end.latitude, line.end.latitude, 2e-12);
        close(
            E.WGS84.cartographicToCartesian(end).distanceTo(
                E.WGS84.cartographicToCartesian(line.end),
            ),
            0,
            1e-7,
        );
        for (const fraction of [-1, 0, 0.25, 0.5, 1, 2, 3]) {
            const p = line.interpolateUsingFraction(fraction);
            assert.ok(Number.isFinite(p.longitude) && Number.isFinite(p.latitude));
        }
    }
    const antipode = new G(undefined, C.fromDegrees(0, 0), C.fromDegrees(180, 0));
    close(antipode.surfaceDistance, 20003931.458625447, 1e-7);
    assert.throws(() => antipode.interpolateUsingSurfaceDistance(Infinity), RangeError);
    assert.throws(() => new G(new E(3, 2, 1)), RangeError);
});
test('sphere distances agree with an independent central-angle formula', () => {
    let seed = 17;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    for (let i = 0; i < 200; i++) {
        const p = C.fromDegrees(random() * 360 - 180, random() * 178 - 89),
            q = C.fromDegrees(random() * 360 - 180, random() * 178 - 89);
        const u = E.UNIT_SPHERE.cartographicToCartesian(p),
            v = E.UNIT_SPHERE.cartographicToCartesian(q);
        const expected = Math.atan2(u.clone().cross(v).length(), u.dot(v));
        close(new G(E.UNIT_SPHERE, p, q).surfaceDistance, expected, 3e-14);
    }
});
test('oblate and prolate paths preserve reciprocity and endpoint interpolation', () => {
    for (const f of [-1 / 300, 1 / 300, 0.02]) {
        const ellipsoid = new E(1000, 1000, 1000 * (1 - f));
        const a = C.fromDegrees(170, -63),
            b = C.fromDegrees(-9.9999, 62.9999);
        const line = new G(ellipsoid, a, b),
            reverse = new G(ellipsoid, b, a),
            p = line.interpolateUsingFraction(1);
        close(line.surfaceDistance, reverse.surfaceDistance, 1e-9);
        close(p.latitude, b.latitude, 2e-12);
        angle(p.longitude, b.longitude);
        angle(line.endHeading, reverse.startHeading + Math.PI);
    }
});
