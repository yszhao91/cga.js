import { type DemoDefinition, n, numeric, colors, select } from './model';
import { cloud, path, faceMesh, shapeDrawing, witnesses, ring } from './draw';
export const squareCode = `const square=[v3(-2,-2,0),v3(2,-2,0),v3(2,2,0),v3(-2,2,0)];`;
export const seededCode = `function randomPoints(count,seed=73,space=3){let s=seed>>>0;const rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};return Array.from({length:count},()=>v3((rand()*2-1)*space,(rand()*2-1)*space,(rand()*2-1)*space));}`;
export const planarDemos: DemoDefinition[] = [
    ...(['intersection', 'union', 'difference', 'xor'] as const).map(
        (operation) =>
            ({
                id: 'polygon-' + operation,
                title:
                    '多边形' +
                    { intersection: '交集', union: '并集', difference: '差集', xor: '异或' }[
                        operation
                    ],
                category: '平面算法',
                description:
                    '移动橙色裁剪轮廓，绿色显示实际布尔运算结果。多个结果轮廓和孔洞均完整显示。',
                apis: ['clipPolygons'],
                controls: [numeric('shift', '裁剪轮廓 X', 1, -4, 4)],
                code: (p) =>
                    `const {v3}=cga;${squareCode}\nconst clip=[v3(-1+${n(p, 'shift')},-1,0),v3(1+${n(p, 'shift')},-1,0),v3(1+${n(p, 'shift')},3,0),v3(-1+${n(p, 'shift')},3,0)];\nconst result=cga.clipPolygons([square],[clip],'${operation}',v3(0,0,1));`,
                expose: ['square', 'clip'],
                scene: (s) => ({
                    planar: true,
                    drawings: [
                        path(s.square, colors.a, true, '输入 A'),
                        path(s.clip, colors.b, true, '输入 B'),
                        ...s.result.flatMap((r: any[]) => ring(r, colors.result, '布尔结果')),
                    ],
                }),
                metrics: (s) => ({
                    结果轮廓数: s.result.length,
                    结果顶点: s.result.reduce((sum: number, r: any[]) => sum + r.length, 0),
                }),
            }) as DemoDefinition,
    ),
    ...(['Miter', 'Round', 'Square'] as const).map(
        (join) =>
            ({
                id: 'offset-' + join.toLowerCase(),
                title: '多边形偏移 · ' + join,
                category: '平面算法',
                description: '正值向外扩张，负值收缩。比较尖角、圆角与方角连接。',
                apis: ['offsetPaths', 'Polygon.offset', 'Polyline.OffsetPaths'],
                controls: [numeric('delta', '偏移距离', 0.5, -1.8, 2)],
                code: (p) =>
                    `const {v3}=cga;\nconst input=[v3(-2,-1,0),v3(0,-2,0),v3(2,0,0),v3(0,2,0),v3(-1,0,0)];\nconst result=cga.offsetPaths([input],${n(p, 'delta')},v3(0,0,1),cga.JoinType.${join},cga.EndType.etClosedPolygon);`,
                expose: ['input'],
                scene: (s) => ({
                    planar: true,
                    drawings: [
                        path(s.input, colors.a, true, '原轮廓'),
                        ...s.result.flatMap((r: any[]) => ring(r, colors.result, '偏移轮廓')),
                    ],
                }),
                metrics: (s) => ({ 轮廓数: s.result.length }),
            }) as DemoDefinition,
    ),
    {
        id: 'polyline-offset',
        title: '开放折线描边与圆角',
        category: '平面算法',
        description: '改变描边宽度，同时观察开放折线偏移轮廓与 corner 圆角路径。',
        apis: ['Polyline.offset', 'Polyline.corner'],
        controls: [numeric('width', '半描边宽度', 0.4, 0.05, 1.2)],
        code: (p) =>
            `const {v3}=cga;\nconst input=new cga.Polyline([v3(-3,-1,0),v3(-1,1,0),v3(1,-1,0),v3(3,1,0)],v3(0,0,1));\nconst outline=input.offset(${n(p, 'width')},v3(0,0,1),cga.EndType.Round,cga.JoinType.Round);\nconst rounded=input.corner(${n(p, 'width')},v3(0,0,1));\nconst result={outline:outline.array,rounded:rounded.array};`,
        expose: ['input'],
        scene: (s) => ({
            planar: true,
            drawings: [
                path(s.input.array, colors.a, false, '原折线'),
                path(s.result.outline, colors.result, true, '描边'),
                path(s.result.rounded, colors.b, false, '圆角'),
            ],
        }),
    },
    {
        id: 'polygon-clean',
        title: '轮廓去噪与折线简化',
        category: '平面算法',
        description: '提高容差，比较原始密集点和清理后的折线/多边形。',
        apis: ['cleanPolygon', 'simplifyPointList', 'Polyline.CleanPolygon'],
        controls: [numeric('tolerance', '清理容差', 0.12, 0.01, 0.7, 0.01)],
        code: (p) =>
            `const {v3}=cga;\nconst input=Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2;const radius=2+0.08*Math.sin(i*1.7);return v3(radius*Math.cos(a),radius*Math.sin(a),0);});\nconst result=cga.cleanPolygon(input,${n(p, 'tolerance')},v3(0,0,1));\nconst simplified=cga.simplifyPointList(input.map(p=>p.clone()),${n(p, 'tolerance')},0.12);`,
        expose: ['input', 'simplified'],
        scene: (s) => ({
            planar: true,
            drawings: [
                cloud(s.input, colors.muted, '原始点'),
                path(s.result, colors.result, true, '清理结果'),
                cloud(s.result, colors.result, '保留点'),
            ],
        }),
        metrics: (s) => ({
            原始点数: s.input.length,
            清理点数: s.result.length,
            折线简化点数: s.simplified.length,
        }),
    },
    {
        id: 'polygon-simplify',
        title: '自交多边形整理',
        category: '平面算法',
        description: '偶奇填充将自交轮廓整理为简单多边形，完整显示所有输出轮廓。',
        apis: ['simplifyPolygon', 'Polyline.SimplifyPolygon'],
        controls: [numeric('cross', '交叉点位置', 0.5, -1, 1)],
        code: (p) =>
            `const {v3}=cga;\nconst input=[v3(-2,-2,0),v3(2,2,0),v3(-2,2,0),v3(2,-2,0),v3(${n(p, 'cross')},-2.5,0)];\nconst result=cga.simplifyPolygon(input,v3(0,0,1));`,
        expose: ['input'],
        scene: (s) => ({
            planar: true,
            drawings: [
                path(s.input, colors.a, true, '自交输入'),
                ...s.result.flatMap((r: any[]) => ring(r, colors.result, '简单轮廓')),
            ],
        }),
    },
    {
        id: 'polygon-containment',
        title: '带孔多边形包含与距离',
        category: '平面算法',
        description: '移动测试点穿过外轮廓与孔洞，查看填充面距离和包含结果；孔洞边界也属于闭合面。',
        apis: [
            'Polygon.containsPoint',
            'Polygon.containPoint',
            'Shape.containsPoint',
            'Shape.triangulate',
            'Shape.toGeometry',
            'Shape.toBufferGeometry',
        ],
        controls: [numeric('x', '测试点 X', 0, -3, 3)],
        code: (p) =>
            `const {v3}=cga;${squareCode}\nconst hole=[v3(-0.7,-0.7,0),v3(0.7,-0.7,0),v3(0.7,0.7,0),v3(-0.7,0.7,0)];\nconst shape=new cga.Shape(square,[hole],v3(0,0,1));\nconst point=v3(${n(p, 'x')},0.2,0);\nconst result={inside:shape.containsPoint(point),...shape.queryDistance(point),triangles:shape.triangulate().length/3};`,
        expose: ['shape', 'point'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...shapeDrawing(s.shape, colors.a, '带孔填充面'),
                cloud([s.point], s.result.inside ? colors.result : colors.danger, '测试点'),
                ...witnesses(s.result),
            ],
        }),
        metrics: (s) => ({
            包含: s.result.inside,
            距离: s.result.distance,
            三角形数: s.result.triangles,
        }),
    },
    {
        id: 'triangulation',
        title: '带孔三角剖分与法线投影',
        category: '平面算法',
        description: '改变孔洞大小与平面倾角，剖分结果同步更新；绿色边线是实际返回的三角形。',
        apis: ['triangulation', 'MeshTool.trianglutionToGeometryBuffer'],
        controls: [
            numeric('hole', '孔洞半宽', 0.7, 0.1, 1.5),
            numeric('tilt', '绕 X 倾角', 0, 0, 90, 1),
        ],
        code: (p) =>
            `const {v3}=cga;${squareCode}\nconst h=${n(p, 'hole')};\nconst hole=[v3(-h,-h,0),v3(h,-h,0),v3(h,h,0),v3(-h,h,0)];\nconst q=cga.quat().setFromAxisAngle(v3(1,0,0),cga.toRadians(${n(p, 'tilt')}));\nconst boundary=cga.applyQuat(square,q,false),holes=[cga.applyQuat(hole,q,false)];\nconst normal=v3(0,0,1).applyQuat(q);\nconst result=cga.triangulation(boundary,holes,{normal});\nconst vertices=[...boundary,...holes.flat()];`,
        expose: ['vertices', 'boundary', 'holes'],
        scene: (s) => ({
            drawings: [
                faceMesh(
                    s.vertices,
                    Array.from({ length: s.result.length / 3 }, (_, i) =>
                        s.result.slice(i * 3, i * 3 + 3),
                    ),
                    colors.result,
                    '剖分三角形',
                ),
                path(s.boundary, colors.a, true, '外边界'),
                ...s.holes.map((r: any[]) => path(r, colors.b, true, '孔洞')),
            ],
        }),
        metrics: (s) => ({ 顶点: s.vertices.length, 三角形: s.result.length / 3 }),
    },
    {
        id: 'convex-hull',
        title: '共面点集凸包',
        category: '点云与剖分',
        description: '用固定种子生成点集，改变点数并观察单调链凸包。',
        apis: ['convexHull', 'ConvexHull'],
        controls: [numeric('count', '点数', 32, 8, 100, 1)],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=randomPoints(${n(p, 'count')}).map(p=>p.set(p.x,p.y,0));\nconst result=cga.convexHull(points,v3(0,0,1));\nconst classHull=new cga.ConvexHull(points,{planeNormal:v3(0,0,1)}).hull;`,
        expose: ['points'],
        scene: (s) => ({
            planar: true,
            drawings: [cloud(s.points, colors.a), ...ring(s.result, colors.result, '凸包')],
        }),
        metrics: (s) => ({ 输入点数: s.points.length, 凸包顶点: s.result.length }),
    },
    {
        id: 'convex-hull-3d',
        title: '三维凸包与朝外面',
        category: '点云与剖分',
        description: '旋转查看三维点集与其凸包。透明绿色面由算法返回的 faces 绘制。',
        apis: ['convexHull3D'],
        controls: [numeric('count', '点数', 24, 8, 80, 1)],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=randomPoints(${n(p, 'count')});\nconst result=cga.convexHull3D(points);`,
        expose: ['points'],
        scene: (s) => ({
            drawings: [
                cloud(s.points, colors.a),
                faceMesh(s.result.vertices, s.result.faces, colors.result, '三维凸包'),
            ],
        }),
        metrics: (s) => ({
            仿射维度: s.result.dimension,
            凸包顶点: s.result.vertices.length,
            三角面: s.result.faces.length,
        }),
    },
    {
        id: 'closest-pair',
        title: '三维最近点对',
        category: '点云与剖分',
        description: '改变点数，绿色连接线标识全局最近点对；参数返回原始点索引。',
        apis: ['closestPair'],
        controls: [numeric('count', '点数', 40, 8, 150, 1)],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=randomPoints(${n(p, 'count')});\nconst result=cga.closestPair(points);`,
        expose: ['points'],
        scene: (s) => ({ drawings: [cloud(s.points, colors.a), ...witnesses(s.result)] }),
        metrics: (s) => ({
            点数: s.points.length,
            最近距离: s.result.distance,
            原始索引: s.result.parameters,
        }),
    },
    ...(['Delaunay', 'Delaunator', 'DelaunaySlow'] as const).map(
        (type) =>
            ({
                id: 'delaunay-' + type.toLowerCase(),
                title: 'Delaunay 三角网 · ' + type,
                category: '点云与剖分',
                description: '固定种子生成 XY 点集，显示实际三角网；每种入口独立执行，保留输入点。',
                apis: [type, `${type}.from`, `${type}.fromVecs`, `${type}.triangulation`],
                controls: [numeric('count', '点数', 24, 6, 60, 1)],
                code: (p) =>
                    `const {v3}=cga;${seededCode}\nconst points=randomPoints(${n(p, 'count')}).map(p=>p.set(p.x,p.y,0));\nconst result=${type === 'Delaunay' ? 'Array.from(cga.Delaunay.from(points.flatMap(p=>[p.x,p.y])).triangles)' : type === 'Delaunator' ? 'Array.from(cga.Delaunator.fromVecs(points).triangles)' : 'new cga.DelaunaySlow().triangulation(points)'};`,
                expose: ['points'],
                scene: (s) => ({
                    planar: true,
                    drawings: [
                        faceMesh(
                            s.points,
                            Array.from({ length: s.result.length / 3 }, (_, i) =>
                                s.result.slice(i * 3, i * 3 + 3),
                            ),
                            colors.result,
                            '三角网',
                        ),
                        cloud(s.points, colors.a),
                    ],
                }),
                metrics: (s) => ({ 点数: s.points.length, 三角形: s.result.length / 3 }),
            }) as DemoDefinition,
    ),
    {
        id: 'voronoi',
        title: 'Voronoi 单元、邻居与最近站点',
        category: '点云与剖分',
        description: '移动查询点，显示裁剪后的所有单元及最近站点的邻接关系。',
        apis: [
            'Delaunay.voronoi',
            'Delaunay.find',
            'Delaunay.neighbors',
            'Voronoi.cellPolygons',
            'Voronoi.cellPolygon',
            'Voronoi.contains',
            'Voronoi.neighbors',
        ],
        controls: [numeric('x', '查询点 X', 0, -3, 3), numeric('count', '站点数', 14, 4, 30, 1)],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=randomPoints(${n(p, 'count')}).map(p=>p.set(p.x,p.y,0));\nconst d=cga.Delaunay.from(points.flatMap(p=>[p.x,p.y]));\nconst voronoi=d.voronoi([-4,-4,4,4]);\nconst query=v3(${n(p, 'x')},0.5,0);\nconst nearest=d.find(query.x,query.y);\nconst result={cells:[...voronoi.cellPolygons()],nearest,neighbors:[...d.neighbors(nearest)]};`,
        expose: ['points', 'query'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...s.result.cells.map((r: number[][]) =>
                    path(r, colors.muted, true, 'Voronoi 单元'),
                ),
                cloud(s.points, colors.a, '站点'),
                cloud([s.query], colors.b, '查询点'),
                ...s.result.neighbors.map((i: number) =>
                    path([s.points[s.result.nearest], s.points[i]], colors.result, false, '邻接'),
                ),
            ],
        }),
        metrics: (s) => ({
            单元数: s.result.cells.length,
            最近站点: s.result.nearest,
            邻居: s.result.neighbors,
        }),
    },
];
