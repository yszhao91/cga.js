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
    const query: DistanceResult = shape.queryDistance(v3());
    const result: DistanceResult = shape.distancePoint(v3());
    const length: number = result.distance;
    const closest = result.closests[0];
    const clone: GeometryQuery<any> = shape.clone();
    clone.copy(shape);
    void [length, closest, query, distance(shape, v3())];
}
const cells = Delaunay.from([0, 0, 1, 0, 0, 1]).voronoi(undefined).cellPolygons();
void cells;

import { IK, GIS, Robust, CSG, HVec3, Shape, Curve, extrudeNext } from '@xort/cga';
import { GLView, ThreeBSP } from '@xort/cga/three';
import { shaders } from '@xort/cga/shaders';
const chain = IK.Skeleton.fromPoints([v3(), v3(1, 0, 0)]);
const solved: IK.SolveResult = new IK.CCDSolver().solve(chain, v3(0, 1, 0));
const high = new HVec3('0.1', '0.2', '0.3').normalize();
const geographic: GIS.Cartographic | undefined = GIS.GVec3.fromDegrees(0, 0).toCartographic();
const task = new GIS.TaskProcessor<number, number>((value) => value * 2);
const scheduled: Promise<number> | undefined = task.scheduleTask(2);
const plane = new Robust.Plane(new Robust.Vec(0, 0, 0), new Robust.Vec(0, 0, 1));
const solid = new CSG.BSP();
void [
    solved,
    high,
    geographic,
    scheduled,
    plane,
    solid,
    GLView,
    ThreeBSP,
    shaders,
    Shape,
    Curve,
    extrudeNext,
];
