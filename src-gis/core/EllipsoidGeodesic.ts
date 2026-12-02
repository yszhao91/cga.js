import { Geodesic } from '../math/geodesic/kernel';
import { Cartographic } from './Cartographic';
import { Ellipsoid } from '../math/ellipsoid';

/** Internal TypeScript Karney geodesics; antipodal inputs are supported. */
export class EllipsoidGeodesic {
    start = new Cartographic();
    end = new Cartographic();
    surfaceDistance = 0;
    startHeading = 0;
    endHeading = 0;
    private geodesic: Geodesic;
    constructor(
        public ellipsoid: Ellipsoid = Ellipsoid.WGS84,
        start?: Cartographic,
        end?: Cartographic,
    ) {
        this.geodesic = this.createGeodesic(ellipsoid);
        if (start && end) this.setEndPoints(start, end);
    }
    private createGeodesic(e: Ellipsoid) {
        if (e.x !== e.y)
            throw new RangeError('Geodesics require an ellipsoid of revolution about Z');
        return new Geodesic(e.x, (e.x - e.z) / e.x);
    }
    setEndPoints(start: Cartographic, end: Cartographic) {
        this.start = start.clone().validate();
        this.end = end.clone().validate();
        return this.computeProperties();
    }
    computeProperties(ellipsoid = this.ellipsoid) {
        this.ellipsoid = ellipsoid;
        this.geodesic = this.createGeodesic(ellipsoid);
        const d = 180 / Math.PI,
            r = this.geodesic.Inverse(
                this.start.latitude * d,
                this.start.longitude * d,
                this.end.latitude * d,
                this.end.longitude * d,
            );
        this.surfaceDistance = r.s12!;
        this.startHeading = (r.azi1! * Math.PI) / 180;
        this.endHeading = (r.azi2! * Math.PI) / 180;
        if (![this.surfaceDistance, this.startHeading, this.endHeading].every(Number.isFinite))
            throw new RangeError('Geodesic solver could not produce finite properties');
        return this;
    }
    interpolateUsingSurfaceDistance(distance: number, result?: Cartographic) {
        if (!Number.isFinite(distance)) throw new RangeError('Distance must be finite');
        const d = 180 / Math.PI,
            r = this.geodesic.Direct(
                this.start.latitude * d,
                this.start.longitude * d,
                this.startHeading * d,
                distance,
            );
        return Cartographic.fromDegrees(r.lon2!, r.lat2!, 0, result);
    }
    interpolateUsingFraction(fraction: number, result?: Cartographic) {
        return this.interpolateUsingSurfaceDistance(fraction * this.surfaceDistance, result);
    }
}
