import type { Vec3 } from '../../src/math/Vec3';
import { Ellipsoid } from '../math/ellipsoid';

/** Longitude / geodetic latitude in radians; height in meters for WGS84. */
export class Cartographic {
    constructor(
        public longitude = 0,
        public latitude = 0,
        public height = 0,
    ) {
        this.validate();
    }
    validate() {
        if (
            ![this.longitude, this.latitude, this.height].every(Number.isFinite) ||
            Math.abs(this.latitude) > Math.PI / 2
        )
            throw new RangeError('Invalid cartographic coordinates');
        return this;
    }
    static fromRadians(longitude = 0, latitude = 0, height = 0, result = new Cartographic()) {
        const value = new Cartographic(longitude, latitude, height);
        return Object.assign(result, value);
    }
    static fromDegrees(longitude = 0, latitude = 0, height = 0, result?: Cartographic) {
        return this.fromRadians(
            (longitude * Math.PI) / 180,
            (latitude * Math.PI) / 180,
            height,
            result,
        );
    }
    static fromGVec3(vec: Vec3, ellipsoid = Ellipsoid.WGS84) {
        return ellipsoid.cartesianToCartographic(vec);
    }
    clone() {
        return new Cartographic(this.longitude, this.latitude, this.height);
    }
}
export { wgs84OneOverRadii, wgs84OneOverRadiiSquared } from '../gis';
