import { type DemoDefinition, n, numeric, colors } from './model';
import { cloud, path, faceMesh, shapeDrawing } from './draw';
import { seededCode, squareCode } from './planar';
export const spatialDemos: DemoDefinition[] = [
    ...['KdTree', 'QuadTree'].map(
        (type) =>
            ({
                id: 'tree-' + type.toLowerCase(),
                title: type + ' 最近邻与范围查询',
                category: '空间索引',
                description: '移动查询点；绿色为最近的三个邻居，橙色框为范围窗口，框内点另作标记。',
                apis: [type, ...(type === 'QuadTree' ? ['QuatTree'] : [])],
                controls: [numeric('x', '查询 X', 0, -3, 3)],
                code: (p) =>
                    `const {v3}=cga;${seededCode}\nconst points=randomPoints(60).map(p=>p.set(p.x,p.y,0));\nconst tree=new cga.${type}(points),query=v3(${n(p, 'x')},.5,0);\nconst min=query.clone().add(v3(-1,-1,-.1)),max=query.clone().add(v3(1,1,.1));\nconst result={nearest:tree.nearest(query,3),range:tree.range(min,max)};`,
                expose: ['points', 'query', 'min', 'max'],
                scene: (s) => ({
                    planar: true,
                    drawings: [
                        cloud(s.points, colors.muted),
                        cloud(s.result.range, colors.b, '范围内'),
                        cloud(s.result.nearest, colors.result, '最近邻'),
                        cloud([s.query], colors.a, '查询点'),
                        ...s.result.nearest.map((v: any) => path([s.query, v], colors.result)),
                        path(
                            [
                                [s.min.x, s.min.y, 0],
                                [s.max.x, s.min.y, 0],
                                [s.max.x, s.max.y, 0],
                                [s.min.x, s.max.y, 0],
                            ],
                            colors.b,
                            true,
                        ),
                    ],
                }),
            }) as DemoDefinition,
    ),
    {
        id: 'tree-btree',
        title: '有序树插入、删除与查找',
        category: '空间索引',
        description: '移动阈值，显示有序树中满足条件的值；每个点的横坐标对应存储值。',
        apis: ['BTree', 'Tree'],
        controls: [numeric('threshold', '查询阈值', 5, 0, 10, 1)],
        code: (p) =>
            `const tree=new cga.BTree();[7,2,9,1,4,8,6,3,5].forEach(v=>tree.add(v));\ntree.remove(4);\nconst result=tree.find(v=>v>=${n(p, 'threshold')});`,
        scene: (s) => ({
            planar: true,
            drawings: [
                cloud(
                    s.result.map((x: number) => [x - 5, 0, 0]),
                    colors.result,
                    '查询结果',
                ),
            ],
        }),
    },
    {
        id: 'tree-bsp',
        title: 'BSP 点集分区',
        category: '空间索引',
        description: '移动查询点，绿色显示它所在叶分区中的候选点，分区仅作候选筛选。',
        apis: ['BSP', 'BSP.fromPoints', 'BSP.partition', 'BSP.queryPoint'],
        controls: [numeric('x', '查询 X', 0, -3, 3)],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=randomPoints(60);\nconst tree=cga.BSP.fromPoints(points,6),query=v3(${n(p, 'x')},.2,0);\nconst result=tree.queryPoint(query);`,
        expose: ['points', 'query'],
        scene: (s) => ({
            drawings: [
                cloud(s.points, colors.muted),
                cloud(s.result, colors.result, '候选点'),
                cloud([s.query], colors.b, '查询点'),
            ],
        }),
    },
    {
        id: 'tree-polytree',
        title: '轮廓树、孔洞与岛',
        category: '空间索引',
        description: '三层轮廓按包含关系建立外壳、孔洞和岛；移动点查看偶奇填充包含结果。',
        apis: ['PolyTree', 'PolyTree.buildContours', 'PolyTree.containsPoint'],
        controls: [numeric('x', '查询 X', 0, -3, 3)],
        code: (p) =>
            `const {v3}=cga;${squareCode}\nconst rings=[square,square.map(p=>p.clone().multiplyScalar(.6)),square.map(p=>p.clone().multiplyScalar(.2))];\nconst tree=new cga.PolyTree().buildContours(rings),query=v3(${n(p, 'x')},.1,0);\nconst result={inside:tree.containsPoint(query),contours:tree.contours.map(n=>({depth:n.depth,isHole:n.isHole}))};`,
        expose: ['rings', 'query'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...s.rings.map((r: any[], i: number) =>
                    path(r, [colors.a, colors.b, colors.result][i], true),
                ),
                cloud([s.query], s.result.inside ? colors.result : colors.danger),
            ],
        }),
    },
    {
        id: 'frustum',
        title: '透视视锥体、剔除与线段裁剪',
        category: '空间索引',
        description:
            '视锥体朝向 -Z。移动球体，绿色表示进入视锥，橙色线段显示原始输入，绿色显示裁剪后真正位于六个半空间内的部分。',
        apis: [
            'Frustum',
            'Frustum.setFromPerspective',
            'Frustum.setFromProjectionMatrix',
            'Frustum.containsPoint',
            'Frustum.intersectsSphere',
            'Frustum.intersectSegment',
            'Frustum.simpleIntersectVS',
        ],
        controls: [
            numeric('x', '球体 X', 0, -6, 6),
            numeric('fov', '垂直视场（度）', 60, 25, 100, 1),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst fov=cga.toRadians(${n(p, 'fov')}),near=1,far=6,aspect=1.4;\nconst frustum=new cga.Frustum().setFromPerspective(v3(0,0,2),v3(0,0,-1),v3(0,1,0),fov,aspect,near,far);\nconst corners=[near,far].flatMap(depth=>[-1,1].flatMap(y=>[-1,1].map(x=>v3(x*depth*Math.tan(fov/2)*aspect,y*depth*Math.tan(fov/2),2-depth))));\nconst sphere=new cga.Sphere(v3(${n(p, 'x')},0,-1),.5),segment=[v3(-8,0,-1),v3(8,0,-1)];\nconst result={visible:frustum.intersectsSphere(sphere),contains:frustum.containsPoint(sphere.center),clipped:frustum.intersectSegment(segment),planes:frustum.planes.map(p=>p.toJSON())};`,
        expose: ['corners', 'sphere', 'segment'],
        scene: (s) => ({
            drawings: [
                faceMesh(
                    s.corners,
                    [
                        [0, 1, 3, 2],
                        [4, 6, 7, 5],
                        [0, 4, 5, 1],
                        [2, 3, 7, 6],
                        [0, 2, 6, 4],
                        [1, 5, 7, 3],
                    ],
                    colors.a,
                    '视锥体',
                ),
                ...shapeDrawing(s.sphere, s.result.visible ? colors.result : colors.danger),
                path(s.segment, colors.b),
                ...(s.result.clipped
                    ? [
                          path(s.result.clipped, colors.result),
                          cloud(s.result.clipped, colors.result),
                      ]
                    : []),
            ],
        }),
    },
];
