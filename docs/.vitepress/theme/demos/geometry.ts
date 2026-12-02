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
        title: '全部几何体距离与求交',
        category: '几何查询',
        description:
            '独立选择两侧几何体并移动 A。紫色与橙色为真实输入，绿色连接两侧最近点；无限直线、射线和平面以有限显示范围呈现。支持全部 15×15 组合。',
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
            select('a', '几何体 A', 'Point', geometryKinds),
            select('b', '几何体 B', 'Segment', geometryKinds),
            numeric('ay', 'A 的 Y', 2, -5, 5),
            numeric('ax', 'A 的 X', 1, -5, 5),
            numeric('az', 'A 的 Z', 1, -5, 5),
            numeric('by', 'B 的 Y', 0, -3, 3),
        ],
        code: (p) =>
            `${geometryFactory}\nconst a=makeGeometry(${JSON.stringify(p.a)},${n(p, 'ax')},${n(p, 'ay')},${n(p, 'az')});\nconst b=makeGeometry(${JSON.stringify(p.b)},0,${n(p, 'by')},0);\nconst d=cga.distance(a,b);\nconst result={...d, intersects:cga.intersects(a,b), sharedMethodDistance:a.queryDistance(b).distance};`,
        expose: ['a', 'b'],
        scene: (s) => ({
            drawings: [
                ...shapeDrawing(s.a, colors.a, '几何体 A'),
                ...shapeDrawing(s.b, colors.b, '几何体 B'),
                ...witnesses(s.result),
            ],
        }),
        metrics: (s) => ({
            距离: s.result.distance,
            平方距离: s.result.distanceSqr,
            相交: s.result.intersects,
            参数: s.result.parameters,
        }),
    },
    ...(['Line', 'Ray', 'Segment'] as const).map(
        (kind) =>
            ({
                id: `intersect-${kind.toLowerCase()}-plane`,
                title: `${{ Line: '直线', Ray: '射线', Segment: '线段' }[kind]}与平面交点`,
                category: '几何查询',
                description: '移动平面，观察无限直线、前向射线和有限线段的交点范围差别。',
                apis: [
                    `${kind}.intersectPlane`,
                    'Plane.intersectLine',
                    'Plane.intersectRay',
                    'Plane.intersectSegmentLw',
                ],
                controls: [numeric('height', '平面 Z', 0, -4, 4)],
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
                                      '交点',
                                  ),
                              ]
                            : []),
                    ],
                }),
                metrics: (s) => ({ 存在交点: s.result !== undefined && s.result !== null }),
            }) as DemoDefinition,
    ),
    {
        id: 'segment-intersection',
        title: '线段相交与共线重叠',
        category: '几何查询',
        description: '移动第二条线段，观察单点相交、重叠端点或没有交点。',
        apis: ['Segment.intersectSegment'],
        controls: [
            numeric('shift', '第二线段平移', 0, -3, 3),
            select('mode', '配置', '交叉', ['交叉', '共线']),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst a=new cga.Segment(v3(-2,0,0),v3(2,0,0));\nconst b=${p.mode === '共线' ? `new cga.Segment(v3(${n(p, 'shift')},0,0),v3(${n(p, 'shift') + 2},0,0))` : `new cga.Segment(v3(${n(p, 'shift')},-2,0),v3(${n(p, 'shift')},2,0))`};\nconst result=a.intersectSegment(b);`,
        expose: ['a', 'b'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...shapeDrawing(s.a, colors.a),
                ...shapeDrawing(s.b, colors.b),
                cloud(s.result.points, colors.result, '交点'),
            ],
        }),
        metrics: (s) => ({
            相交: s.result.intersected,
            共线: s.result.colinear,
            交点数量: s.result.points.length,
        }),
    },
    {
        id: 'circle-arc',
        title: '圆弧范围、构造与最近点',
        category: '几何查询',
        description: '改变圆弧长度和查询点角度。点落在弧段范围外时，最近点会落在弧端点。',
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
            numeric('sweep', '有向弧长（度）', 140, -360, 360, 1),
            numeric('angle', '查询点角度（度）', 230, -180, 360, 1),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst arc=new cga.Circle(v3(),2,Math.PI/6,cga.toRadians(${n(p, 'sweep')}),v3(0,0,1));\nconst angle=cga.toRadians(${n(p, 'angle')});\nconst point=v3(3*Math.cos(angle),3*Math.sin(angle),0.5);\nconst sampled=cga.Circle.toVecs(arc.center,arc.radius,arc.startAngle,arc.lengthAngle,arc.normal,64);\nconst result={...arc.queryDistance(point),angleInside:arc.containsAngle(angle),area:arc.area(),sampled};`,
        expose: ['arc', 'point'],
        scene: (s) => ({
            drawings: [
                ...shapeDrawing(s.arc),
                cloud([s.point], colors.b, '查询点'),
                ...witnesses(s.result),
            ],
        }),
        metrics: (s) => ({
            距离: s.result.distance,
            角度在弧内: s.result.angleInside,
            采样点数: s.result.sampled.length,
        }),
    },
    {
        id: 'geometry-serialization',
        title: '几何数据序列化与独立克隆',
        category: '几何查询',
        description: '移动原对象，反序列化得到的绿色对象保持原数据；原对象与副本相互独立。',
        apis: [
            'geometryFromJSON',
            'GeometryQuery.toJSON',
            'GeometryQuery.clone',
            'GeometryQuery.copy',
        ],
        controls: [numeric('shift', '原对象平移', 2, -3, 3)],
        code: (p) =>
            `const {v3}=cga;\nconst original=new cga.Triangle(v3(-1,0,0),v3(1,0,0),v3(0,2,0));\nconst cloned=original.clone();const copied=cloned.clone().copy(original);\nconst serialized=JSON.stringify(original);\nconst restored=cga.geometryFromJSON(JSON.parse(serialized));\noriginal[0].x+=${n(p, 'shift')};\nconst result={serialized,original:original.toJSON(),restored:restored.toJSON(),cloned:cloned.toJSON(),copied:copied.toJSON()};`,
        expose: ['original', 'restored'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...shapeDrawing(s.original, colors.a, '原对象'),
                ...shapeDrawing(s.restored, colors.result, '恢复对象'),
            ],
        }),
    },
];
