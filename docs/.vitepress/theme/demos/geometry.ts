import { type DemoDefinition, n, numeric, select, colors } from './model';
import { shapeDrawing, witnesses, path, cloud } from './draw';
export const geometryKinds = [
    'Point',
    'Line',
    'Ray',
    'Segment',
    'Plane',
    'Triangle',
    'Rectangle',
    'Circle',
    'Disk',
    'Sphere',
    'Capsule',
    'Box',
    'Polyline',
    'Polygon',
    'Shape',
];
export const geometryFactory = `function makeGeometry(kind, x, y, z) {
  const {v3}=cga, p=v3(x,y,z), move=(a,b,c=0)=>v3(a+x,b+y,c+z);
  switch(kind) {
    case 'Point': return p;
    case 'Line': return cga.line(p,move(3,0,0));
    case 'Ray': return new cga.Ray(p,v3(1,0,0));
    case 'Segment': return cga.segment(move(-2,0),move(2,0));
    case 'Plane': return cga.Plane.setFromPointNormal(p,v3(0,1,0));
    case 'Triangle': return new cga.Triangle(move(-1.5,-1),move(1.5,-1),move(0,1.5));
    case 'Rectangle': return new cga.Rectangle(move(-1.5,-1),move(1.5,-1),move(1.5,1),move(-1.5,1));
    case 'Circle': return new cga.Circle(p,1,0,Math.PI*2,v3(0,0,1));
    case 'Disk': return cga.disk(p,1,v3(0,0,1));
    case 'Sphere': return new cga.Sphere(p,1);
    case 'Capsule': return new cga.Capsule(move(-1,0),move(1,0),0.5);
    case 'Box': return new cga.Box(move(-1,-1,-1),move(1,1,1));
    case 'Polyline': return new cga.Polyline([move(-2,0),move(0,1),move(2,-1)]);
    case 'Polygon': return new cga.Polygon([move(-2,-1),move(2,-1),move(2,1),move(0,0),move(-2,1)],v3(0,0,1));
    case 'Shape': return new cga.Shape([move(-2,-2),move(2,-2),move(2,2),move(-2,2)],[[move(-0.5,-0.5),move(0.5,-0.5),move(0.5,0.5),move(-0.5,0.5)]],v3(0,0,1));
    default: throw new Error('Unknown geometry '+kind);
  }
}`;
export const geometryDemos: DemoDefinition[] = [
    {
        id: 'geometry-distance',
        frameKey: (p) => `${p.a}/${p.b}`,
        title: 'Geometry distance and intersection',
        category: 'Geometry queries',
        description:
            'Choose any pair of 15 geometry types. Green connects the closest points; infinite objects use a finite display extent.',
        apis: [
            'distance',
            'intersects',
            'circleDistance',
            'diskDistance',
            'GeometryQuery.queryDistance',
            'Point',
            'Vec3.distancePoint',
            'Line',
            'Ray',
            'Segment',
            'Plane',
            'Triangle',
            'Rectangle',
            'Circle',
            'Disk',
            'Sphere',
            'Capsule',
            'Box',
            'Polyline',
            'Polygon',
            'Shape',
            'line',
            'segment',
            'circle',
            'disk',
        ],
        controls: [
            select('a', 'Geometry A', 'Point', geometryKinds),
            select('b', 'Geometry B', 'Segment', geometryKinds),
            numeric('ay', 'A Y', 2, -5, 5),
            numeric('ax', 'A X', 1, -5, 5),
            numeric('az', 'A Z', 1, -5, 5),
            numeric('by', 'B Y', 0, -3, 3),
        ],
        code: (p) =>
            `${geometryFactory}\nconst a=makeGeometry(${JSON.stringify(p.a)},${n(p, 'ax')},${n(p, 'ay')},${n(p, 'az')});\nconst b=makeGeometry(${JSON.stringify(p.b)},0,${n(p, 'by')},0);\nconst d=cga.distance(a,b);\nconst result={...d, intersects:cga.intersects(a,b), sharedMethodDistance:a.queryDistance(b).distance};`,
        expose: ['a', 'b'],
        scene: (s) => ({
            drawings: [
                ...shapeDrawing(s.a, colors.a, 'Geometry A'),
                ...shapeDrawing(s.b, colors.b, 'Geometry B'),
                ...witnesses(s.result),
            ],
        }),
        metrics: (s) => ({
            Distance: s.result.distance,
            'Squared distance': s.result.distanceSqr,
            Intersecting: s.result.intersects,
            Parameters: s.result.parameters,
        }),
    },
    ...(['Line', 'Ray', 'Segment'] as const).map(
        (kind) =>
            ({
                id: `intersect-${kind.toLowerCase()}-plane`,
                title: `${{ Line: 'Line', Ray: 'Ray', Segment: 'Segment' }[kind]}–plane intersection`,
                category: 'Geometry queries',
                description: 'Move the plane and compare the domains of a line, ray and segment.',
                apis: [
                    `${kind}.intersectPlane`,
                    'Plane.intersectLine',
                    'Plane.intersectRay',
                    'Plane.intersectSegmentLw',
                ],
                controls: [numeric('height', 'Plane Z', 0, -4, 4)],
                code: (p) =>
                    `const {v3}=cga;\nconst a=${kind === 'Line' ? 'new cga.Line(v3(-1,-1,2),v3(1,1,-1))' : kind === 'Ray' ? 'new cga.Ray(v3(-1,-1,2),v3(1,1,-1))' : 'new cga.Segment(v3(-1,-1,2),v3(1,1,-1))'};\nconst plane=new cga.Plane(v3(0,0,1),${-n(p, 'height')});\nconst result=a.intersectPlane(plane);`,
                expose: ['a', 'plane'],
                scene: (s) => ({
                    drawings: [
                        ...shapeDrawing(s.a, colors.a),
                        ...shapeDrawing(s.plane, colors.b),
                        ...(s.result
                            ? [
                                  cloud(
                                      Array.isArray(s.result) ? s.result : [s.result],
                                      colors.result,
                                      'Intersection',
                                  ),
                              ]
                            : []),
                    ],
                }),
                metrics: (s) => ({
                    'Has intersection': s.result !== undefined && s.result !== null,
                }),
            }) as DemoDefinition,
    ),
    {
        id: 'segment-intersection',
        title: 'Segment intersection and overlap',
        category: 'Geometry queries',
        description:
            'Move the second segment to inspect point intersections and collinear overlap.',
        apis: ['Segment.intersectSegment'],
        controls: [
            numeric('shift', 'Segment B offset', 0, -3, 3),
            select('mode', 'Configuration', 'Crossing', ['Crossing', 'Collinear']),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst a=new cga.Segment(v3(-2,0,0),v3(2,0,0));\nconst b=${p.mode === 'Collinear' ? `new cga.Segment(v3(${n(p, 'shift')},0,0),v3(${n(p, 'shift') + 2},0,0))` : `new cga.Segment(v3(${n(p, 'shift')},-2,0),v3(${n(p, 'shift')},2,0))`};\nconst result=a.intersectSegment(b);`,
        expose: ['a', 'b'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...shapeDrawing(s.a, colors.a),
                ...shapeDrawing(s.b, colors.b),
                cloud(s.result.points, colors.result, 'Intersection'),
            ],
        }),
        metrics: (s) => ({
            Intersecting: s.result.intersected,
            Collinear: s.result.colinear,
            'Intersection count': s.result.points.length,
        }),
    },
    {
        id: 'circle-arc',
        title: 'Arc bounds and closest points',
        category: 'Geometry queries',
        description: 'Points outside the angular range project to an arc endpoint.',
        apis: [
            'Circle.pointAt',
            'Circle.closestPoint',
            'Circle.containsAngle',
            'Circle.toVecs',
            'Circle.arc1',
            'Circle.arc2',
            'Circle.setFrom3Points',
            'calcCircleFromThreePoint',
            'Circle.area',
        ],
        controls: [
            numeric('sweep', 'Signed arc length (deg)', 140, -360, 360, 1),
            numeric('angle', 'Query angle (deg)', 230, -180, 360, 1),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst arc=new cga.Circle(v3(),2,Math.PI/6,cga.toRadians(${n(p, 'sweep')}),v3(0,0,1));\nconst angle=cga.toRadians(${n(p, 'angle')});\nconst point=v3(3*Math.cos(angle),3*Math.sin(angle),0.5);\nconst sampled=cga.Circle.toVecs(arc.center,arc.radius,arc.startAngle,arc.lengthAngle,arc.normal,64);\nconst result={...arc.queryDistance(point),angleInside:arc.containsAngle(angle),area:arc.area(),sampled};`,
        expose: ['arc', 'point'],
        scene: (s) => ({
            drawings: [
                ...shapeDrawing(s.arc),
                cloud([s.point], colors.b, 'Query point'),
                ...witnesses(s.result),
            ],
        }),
        metrics: (s) => ({
            Distance: s.result.distance,
            'Angle in arc': s.result.angleInside,
            'Sample count': s.result.sampled.length,
        }),
    },
    {
        id: 'geometry-serialization',
        title: 'Serialization and independent copies',
        category: 'Geometry queries',
        description: 'Move the original shape; the restored copy keeps its own coordinates.',
        apis: [
            'geometryFromJSON',
            'GeometryQuery.toJSON',
            'GeometryQuery.clone',
            'GeometryQuery.copy',
        ],
        controls: [numeric('shift', 'Original offset', 2, -3, 3)],
        code: (p) =>
            `const {v3}=cga;\nconst original=new cga.Triangle(v3(-1,0,0),v3(1,0,0),v3(0,2,0));\nconst cloned=original.clone();const copied=cloned.clone().copy(original);\nconst serialized=JSON.stringify(original);\nconst restored=cga.geometryFromJSON(JSON.parse(serialized));\noriginal[0].x+=${n(p, 'shift')};\nconst result={serialized,original:original.toJSON(),restored:restored.toJSON(),cloned:cloned.toJSON(),copied:copied.toJSON()};`,
        expose: ['original', 'restored'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...shapeDrawing(s.original, colors.a, 'Original'),
                ...shapeDrawing(s.restored, colors.result, 'Restored'),
            ],
        }),
    },
];
