import { Vec3 } from '../../src/math/Vec3';
import { Ellipsoid } from './ellipsoid';
import { Cartographic } from '../core/Cartographic';
import { wgs84RadiiSquared } from '../gis';

export class GVec3 extends Vec3 {
    static fromDegrees(
        longitude: number,
        latitude: number,
        height = 0,
        ellipsoid: Vec3 | Ellipsoid = wgs84RadiiSquared,
    ) {
        return this.fromRadians(
            (longitude * Math.PI) / 180,
            (latitude * Math.PI) / 180,
            height,
            ellipsoid,
        );
    }
    static fromRadians(
        longitude: number,
        latitude: number,
        height = 0,
        ellipsoid: Vec3 | Ellipsoid = wgs84RadiiSquared,
    ) {
        const shape =
            ellipsoid instanceof Ellipsoid
                ? ellipsoid
                : new Ellipsoid(
                      Math.sqrt(ellipsoid.x),
                      Math.sqrt(ellipsoid.y),
                      Math.sqrt(ellipsoid.z),
                  );
        return shape.cartographicToCartesian(
            new Cartographic(longitude, latitude, height),
            new GVec3(),
        ) as GVec3;
    }
    static toCartographic(point: Vec3, ellipsoid = Ellipsoid.WGS84) {
        return ellipsoid.cartesianToCartographic(point);
    }
    toCartographic(ellipsoid = Ellipsoid.WGS84) {
        return GVec3.toCartographic(this, ellipsoid);
    }
}
