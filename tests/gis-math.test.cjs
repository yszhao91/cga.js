const { test } = require('node:test');
const assert = require('node:assert/strict');
const { GIS, v3 } = require('../dist/index.cjs');
const close = (a, b, e = 1e-8) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);
test('WGS84 ECEF has consistent axes and reversible geodetic coordinates', () => {
    const { GVec3, Cartographic, Ellipsoid } = GIS;
    const c = Cartographic.fromDegrees(90, 45, 500);
    close(c.longitude, Math.PI / 2);
    assert.ok(GVec3.fromDegrees(0, 0) instanceof GVec3);
    close(GVec3.fromDegrees(0, 0).x, 6378137);
    close(GVec3.fromDegrees(90, 0).y, 6378137);
    close(GVec3.fromDegrees(0, 90).z, 6356752.3142451793);
    for (const lon of [-180, -120, 0, 90, 179.99])
        for (const lat of [-90, -65, 0, 45, 90])
            for (const h of [-500, 0, 9000]) {
                const expected = Cartographic.fromDegrees(lon, lat, h),
                    actual = GVec3.fromRadians(
                        expected.longitude,
                        expected.latitude,
                        h,
                    ).toCartographic();
                close(actual.latitude, expected.latitude, 1e-12);
                close(actual.height, h, 1e-7);
                if (Math.abs(lat) < 90) close(actual.longitude, expected.longitude, 1e-12);
            }
    assert.equal(GVec3.toCartographic(v3()), undefined);
    assert.throws(() => Cartographic.fromDegrees(1, 91), RangeError);
    assert.throws(() => new Ellipsoid(0, 1, 1), RangeError);
    const custom = new Ellipsoid(10, 10, 8),
        point = Cartographic.fromDegrees(40, 30, 2),
        back = custom.cartesianToCartographic(custom.cartographicToCartesian(point));
    close(back.latitude, point.latitude);
    close(back.height, 2);
});
test('geodesic inverse and interpolation include antipodal and reference cases', () => {
    const { Cartographic: C, EllipsoidGeodesic: G } = GIS;
    const reference = new G(undefined, C.fromDegrees(174.81, -41.32), C.fromDegrees(-5.5, 40.96));
    close(reference.surfaceDistance, 19959679.267, 0.001);
    const end = reference.interpolateUsingFraction(1);
    close(end.latitude, reference.end.latitude);
    close(end.longitude, reference.end.longitude);
    const antipodal = new G(undefined, C.fromDegrees(0, 0), C.fromDegrees(180, 0));
    close(antipodal.surfaceDistance, 20003931.458625, 0.001);
    const identical = new G(undefined, C.fromDegrees(12, 45), C.fromDegrees(12, 45));
    close(identical.surfaceDistance, 0);
    const equator = new G(undefined, C.fromDegrees(0, 0), C.fromDegrees(90, 0));
    close(equator.interpolateUsingFraction(0.5).longitude, Math.PI / 4);
});
test('geographic tiles respect poles, dates, bounds and large levels', () => {
    const scheme = new GIS.GeographicTilingScheme();
    close(scheme.tileXYToRectangle(0, 0, 0).north, Math.PI / 2);
    close(scheme.tileXYToRectangle(1, 0, 0).south, -Math.PI / 2);
    assert.deepEqual(scheme.positionToTileXY(GIS.Cartographic.fromDegrees(0, 90), 0), {
        x: 1,
        y: 0,
    });
    assert.equal(scheme.getNumberOfXTilesAtLevel(32), 2 ** 33);
    assert.throws(() => scheme.tileXYToRectangle(2, 0, 0), RangeError);
    assert.throws(() => scheme.getNumberOfXTilesAtLevel(-1), RangeError);
    const crossing = GIS.Rectangle.fromDegrees(170, -10, -170, 10);
    assert.equal(crossing.contains(GIS.Cartographic.fromDegrees(179, 0)), true);
    assert.equal(crossing.contains(GIS.Cartographic.fromDegrees(-179, 0)), true);
    assert.equal(crossing.contains(GIS.Cartographic.fromDegrees(0, 0)), false);
});
