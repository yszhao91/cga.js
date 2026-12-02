import {
    GeometryQuery,
    DistanceResult,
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
    Polyline,
    Polygon,
    distance,
    Delaunay,
} from '@xort/cga';

const shapes: GeometryQuery<any>[] = [
    v3(),
    new Point(),
    new Line(),
    new Ray(v3(), v3(1, 0, 0)),
    new Segment(),
    new Plane(),
    new Triangle(v3(), v3(1, 0, 0), v3(0, 1, 0)),
    new Rectangle(v3(), v3(1, 0, 0), v3(1, 1, 0), v3(0, 1, 0)),
    new Circle(),
    new Disk(v3(), 1),
    new Sphere(),
    new Capsule(v3(), v3(), 1),
    new Box(),
    new Polyline([v3(), v3(1, 0, 0)]),
    new Polygon([v3(), v3(1, 0, 0), v3(0, 1, 0)]),
];
for (const shape of shapes) {
    const result: DistanceResult = shape.distancePoint(v3());
    const length: number = result.distance;
    const closest = result.closests[0];
    const clone: GeometryQuery<any> = shape.clone();
    clone.copy(shape);
    void [length, closest, distance(shape, v3())];
}
const cells = Delaunay.from([0, 0, 1, 0, 0, 1]).voronoi(undefined).cellPolygons();
void cells;
