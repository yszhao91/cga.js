import { type DemoDefinition, n, numeric, select, colors } from './model';
import { cloud, path, mesh, shapeDrawing } from './draw';
export const profileCode = `const profile=[v3(-.6,-.6,0),v3(.6,-.6,0),v3(.6,.6,0),v3(-.6,.6,0)];`;
export const meshDemos: DemoDefinition[] = [
    {
        id: 'curve-catmull',
        title: 'Catmull–Rom 曲线',
        category: '路径与网格',
        description: '调整控制点与参数化方式；绿色曲线和运动点均使用同一套实际插值计算。',
        apis: ['Curve.catmullRom', 'Curve.cutmull', 'Curve.sample'],
        controls: [
            numeric('height', '控制点 Y', 2, -2, 4),
            select('alpha', '参数化', '0.5', ['0', '0.5', '1']),
            numeric('t', '曲线位置', 0.35, 0, 1, 0.01),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst points=[v3(-3,-1,0),v3(-1,${n(p, 'height')},0),v3(1,-1,1),v3(3,1,0)];\nconst options={alpha:${n(p, 'alpha')}};\nconst result={sampled:cga.Curve.sample(points,80,options),point:cga.Curve.catmullRom(points,${n(p, 't')},options),legacy:cga.Curve.cutmull(points,${n(p, 't')},options)};`,
        expose: ['points'],
        scene: (s) => ({
            drawings: [
                path(s.points, colors.a),
                cloud(s.points, colors.a),
                path(s.result.sampled, colors.result),
                cloud([s.result.point], colors.b, '曲线上当前位置'),
            ],
        }),
    },
    {
        id: 'path-mileage',
        title: '路径里程、重采样与切片',
        category: '路径与网格',
        description: '按累计长度定位，在原折线上等距采样，并显示从起点到当前位置的切片。',
        apis: [
            'Path',
            'Path.getPointByDistance',
            'Path.getPointByDistancePure',
            'Path.splitAverage',
            'Path.splitAverageLength',
            'Path.splitByFromToDistance',
            'Path.totalMileages',
            'Path.getPerMileages',
        ],
        controls: [numeric('fraction', '里程比例', 0.6, 0.05, 1, 0.01)],
        code: (p) =>
            `const {v3}=cga;\nconst route=new cga.Path([v3(-3,-1,0),v3(-1,2,0),v3(1,-1,1),v3(3,1,0)]);\nconst at=route.tlen*${n(p, 'fraction')};\nconst result={length:route.tlen,point:route.getPointByDistancePure(at),sampled:route.splitAverage(12).array,slice:route.splitByFromToDistance(0,at).array,mileages:cga.Path.getPerMileages(route.array)};`,
        expose: ['route'],
        scene: (s) => ({
            drawings: [
                path(s.route.array, colors.a),
                cloud(s.result.sampled, colors.muted),
                path(s.result.slice, colors.result),
                cloud([s.result.point], colors.b, '里程点'),
            ],
        }),
    },
    ...['Miter', 'Round', 'Square'].map(
        (join) =>
            ({
                id: 'extrude-' + join.toLowerCase(),
                title: '路径扫掠 · ' + join,
                category: '路径与网格',
                description:
                    '沿三维路径扫掠截面；调整路径拐角、连接方式与端盖。带孔及闭合路径见专门案例。网格直接来自 extrude 返回值。',
                apis: ['extrude', 'extrudeNext', 'Extrude'],
                controls: [
                    numeric('bend', '拐点 Y', 1, -2, 3),
                    select('end', '端盖', 'Butt', ['Butt', 'Square', 'Round']),
                ],
                code: (p) =>
                    `const {v3}=cga;${profileCode}\nconst route=[v3(-3,0,0),v3(0,${n(p, 'bend')},0),v3(2,0,2)];\nconst result=cga.extrude({shape:profile,path:route,jtType:cga.JoinType.${join},etType:cga.EndType.${p.end},sealStart:true,sealEnd:true,autoIndex:true});`,
                expose: ['route'],
                scene: (s) => ({
                    drawings: [mesh(s.result), path(s.route, colors.b, false, '扫掠路径')],
                }),
                metrics: (s) => ({
                    顶点: s.result.position.length / 3,
                    三角形: (s.result.index?.length ?? s.result.position.length / 3) / 3,
                    UV: s.result.uv.length / 2,
                }),
            }) as DemoDefinition,
    ),
    {
        id: 'link-profiles',
        title: '轮廓缝合与封口',
        category: '路径与网格',
        description: '两个不同大小的截面缝合，绿色显示完整封闭网格，并计算体积。',
        apis: [
            'linkSide',
            'linkSides',
            'linkToGeometry',
            'linksToGeometry',
            'toGeometryBuffer',
            'calculateVolume',
        ],
        controls: [numeric('height', '上截面高度', 3, 0.5, 5)],
        code: (p) =>
            `const {v3}=cga;${profileCode}\nconst upper=profile.map(p=>v3(p.x*2,p.y*2,${n(p, 'height')}));\nconst result=cga.linkSides({shapes:[profile,upper],shapeClosed:true,sealStart:true,sealEnd:true,autoIndex:true});\nconst vertices=Array.from({length:result.position.length/3},(_,i)=>v3(...result.position.slice(i*3,i*3+3)));\nconst indices=result.index??vertices.map((_,i)=>i);\nconst volume=cga.calculateVolume(Array.from({length:indices.length/3},(_,i)=>indices.slice(i*3,i*3+3).map(j=>vertices[j])));\nconst side=cga.linkSide({side0:profile,side1:upper});\nconst compatibility=[cga.linkToGeometry(profile,upper,'xy',true),cga.linksToGeometry([profile,upper],false,true)];`,
        expose: ['profile', 'upper', 'volume'],
        scene: (s) => ({
            drawings: [
                mesh(s.result),
                path(s.profile, colors.a, true),
                path(s.upper, colors.b, true),
            ],
        }),
        metrics: (s) => ({ 体积: s.volume, 三角形: s.result.index.length / 3 }),
    },
    {
        id: 'legacy-extrusion',
        title: '历史挤压入口与 BufferGeometry',
        category: '路径与网格',
        description:
            '旧 extrude_obsolete、便捷适配器和 Extrude 类均调用维护中的内核。选择入口对比真实网格结果。',
        apis: ['extrude_obsolete', 'extrudeToGeometryBuffer', 'Extrude.toBufferGeometry'],
        controls: [
            numeric('height', '路径长度', 3, 1, 5),
            select('entry', '调用入口', 'Extrude', [
                'Extrude',
                'extrudeNext',
                'extrude_obsolete',
                'extrudeToGeometryBuffer',
            ]),
        ],
        code: (p) =>
            `const {v3}=cga;${profileCode}\nconst route=[v3(0,0,0),v3(0,0,${n(p, 'height')})];\nconst options={shape:profile,path:route,sealStart:true,sealEnd:true};\nconst geometry=${p.entry === 'Extrude' ? 'new cga.Extrude(options).toBufferGeometry()' : p.entry === 'extrudeNext' ? 'cga.toGeometryBuffer(cga.extrudeNext(options))' : p.entry === 'extrude_obsolete' ? 'cga.toGeometryBuffer(cga.extrude_obsolete(new cga.Polyline(profile),route,options))' : 'cga.extrudeToGeometryBuffer(new cga.Polyline(profile),route,options)'};\ngeometry.computeBoundingBox();geometry.computeBoundingSphere();geometry.computeVertexNormals();\nconst result={position:Array.from(geometry.getAttribute('position').array),index:geometry.index?Array.from(geometry.index.array):undefined,bounds:geometry.boundingBox};`,
        scene: (s) => ({ drawings: [mesh(s.result)] }),
    },
    {
        id: 'mesh-split',
        title: '网格平面切割与封口',
        category: '路径与网格',
        description: '移动切割平面，分别绘制正侧和负侧网格；封口使用实际切割轮廓，保留顶点属性。',
        apis: ['Plane.splitGeometry', 'splitPlaneGeometry'],
        controls: [
            numeric('height', '切割高度', 1.5, 0.2, 2.8),
            select('cap', '封口', '是', ['是', '否']),
        ],
        code: (p) =>
            `const {v3}=cga;${profileCode}\nconst input=cga.extrude({shape:profile,path:[v3(0,0,0),v3(0,0,3)],sealStart:true,sealEnd:true});\nconst plane=new cga.Plane(v3(0,0,1),${-n(p, 'height')});\nconst result=cga.Plane.splitGeometry(plane,input,{cap:${p.cap === '是'}});\nconst bufferResult=cga.splitPlaneGeometry(plane,cga.toGeometryBuffer(input),{cap:${p.cap === '是'}});`,
        expose: ['plane'],
        scene: (s) => ({
            drawings: [
                mesh(s.result.positive, colors.a, '正侧'),
                mesh(s.result.negative, colors.b, '负侧'),
                ...shapeDrawing(s.plane, colors.muted),
            ],
        }),
        metrics: (s) => ({
            正侧三角形: s.result.positive.position.length / 9,
            负侧三角形: s.result.negative.position.length / 9,
        }),
    },
    {
        id: 'plane-polygon-split',
        title: '线段、三角形与凸多边形切分',
        category: '几何查询',
        description: '移动切割平面，绿色和橙色分别显示切分两侧轮廓；交线上顶点同时属于两侧。',
        apis: ['Plane.splitSegment', 'Plane.splitTriangle', 'Plane.splitConvexPolygon'],
        controls: [numeric('x', '切割 X', 0.2, -2, 2)],
        code: (p) =>
            `const {v3}=cga;\nconst polygon=[v3(-2,-1,0),v3(2,-1,0),v3(0,2,0)];\nconst plane=new cga.Plane(v3(1,0,0),${-n(p, 'x')});\nconst result=plane.splitTriangle(polygon);\nconst segment=plane.splitSegment([polygon[0],polygon[1]]);`,
        expose: ['polygon', 'plane'],
        scene: (s) => ({
            planar: true,
            drawings: [
                path(s.polygon, colors.muted, true),
                path(s.result.positive, colors.result, true),
                path(s.result.negative, colors.b, true),
                path(
                    [
                        [-s.plane.w, -3, 0],
                        [-s.plane.w, 3, 0],
                    ],
                    colors.a,
                ),
            ],
        }),
    },
    {
        id: 'segment-compose',
        title: '无序线段链拼接',
        category: '路径与网格',
        description: '移动第三条线段，使链连接或断开。算法保留所有输入对象，并翻转必要的线段方向。',
        apis: ['compose'],
        controls: [numeric('gap', '连接间隙', 0, 0, 1, 0.05)],
        code: (p) =>
            `const {v3}=cga;\nconst segments=[cga.segment(v3(0,0,0),v3(1,1,0)),cga.segment(v3(-2,-1,0),v3(-1,1,0)),cga.segment(v3(0+${n(p, 'gap')},0,0),v3(-1+${n(p, 'gap')},1,0))];\nconst result=cga.compose(segments);`,
        expose: ['segments'],
        scene: (s) => ({
            planar: true,
            drawings: s.result.flatMap((chain: any[], i: number) =>
                chain.map((segment) =>
                    path(
                        [segment.p0, segment.p1],
                        [colors.a, colors.b, colors.result][i % 3],
                        false,
                        '链 ' + i,
                    ),
                ),
            ),
        }),
        metrics: (s) => ({ 链数: s.result.length, 链长度: s.result.map((c: any[]) => c.length) }),
    },
];
