import { type DemoDefinition, n, numeric, select, colors } from './model';
import { cloud, path, mesh, solidDrawing } from './draw';
export const cubeCode = `function cube(x,y,z,size=2){const r=size/2,points=Array.from({length:8},(_,i)=>new cga.HVec3(x+(i&1?r:-r),y+(i&2?r:-r),z+(i&4?r:-r)));const faces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];return new cga.CSG.BSP(faces.map(f=>new cga.CSG.Polygon(f.map(i=>points[i]))));}`;
export const domainDemos: DemoDefinition[] = [
    ...['union', 'intersect', 'subtract'].map(
        (operation) =>
            ({
                id: 'csg-' + operation,
                title: '高精度实体布尔 · ' + operation,
                category: '高精度与 IK',
                description:
                    '移动第二个立方体，观察 Decimal BSP 返回的实体面；输入为闭合、面朝外的凸多边形集合。',
                apis: ['CSG.BSP', 'CSG.CSG', 'CSG.Polygon', 'CSG.CSGPolygon', 'CSG.Node', 'HVec3'],
                controls: [numeric('x', '立方体 B 的 X', 1, -2.5, 2.5)],
                code: (p) =>
                    `${cubeCode}\nconst a=cube(-.5,0,0),b=cube(${n(p, 'x')},.6,.4);\nconst solid=a.${operation}(b);\nconst result={polygons:solid.toPolygons().map(p=>p.vertices.map(v=>v.toJSON())),faceCount:solid.toPolygons().length};`,
                expose: ['a', 'b', 'solid'],
                scene: (s) => ({
                    drawings: [
                        ...solidDrawing(s.solid),
                        ...solidDrawing(s.a, colors.a).map((d) => ({ ...d, opacity: 0.1 })),
                        ...solidDrawing(s.b, colors.b).map((d) => ({ ...d, opacity: 0.1 })),
                    ],
                }),
                metrics: (s) => ({ 结果多边形: s.result.faceCount }),
            }) as DemoDefinition,
    ),
    {
        id: 'precision-projection',
        title: '任意精度向量与平面投影',
        category: '高精度与 IK',
        description:
            '坐标先用字符串传入 Decimal，输出保留十进制精度。画布显示缩放后的局部差异，避免把高精度结果先转成不精确的大浮点数。',
        apis: [
            'Robust.Vec',
            'Robust.Plane',
            'Robust.HVec3',
            'HVec3',
            'Decimal',
            'Decimal.add',
            'Decimal.div',
            'Decimal.sqrt',
            'Decimal.toString',
        ],
        controls: [numeric('height', '局部 Z', 1, -3, 3)],
        code: (p) =>
            `const a=new cga.HVec3('10000000000000000.1','0','${n(p, 'height')}');\nconst b=new cga.HVec3('10000000000000000.2','0','0');\nconst point=new cga.Robust.Vec('0.1','0.2','${n(p, 'height')}');\nconst plane=new cga.Robust.Plane(new cga.Robust.Vec(0,0,0),new cga.Robust.Vec(0,0,1));\nconst exact=new cga.Decimal('0.1').add('0.2');\nconst result={decimalSum:exact.toString(),oneSeventh:new cga.Decimal(1).div(7).toString(),sqrt2:new cga.Decimal(2).sqrt().toString(),delta:b.clone().sub(a).toJSON(),dot:point.dot(point).toString(),projection:plane.projectPoint(point).toJSON(),signedDistance:plane.signedDistanceTo(point).toString()};`,
        scene: (s, p) => ({
            drawings: [
                cloud([[0.1, 0.2, n(p, 'height')]], colors.a, '原点'),
                cloud([[0.1, 0.2, 0]], colors.result, '投影'),
                path(
                    [
                        [0.1, 0.2, n(p, 'height')],
                        [0.1, 0.2, 0],
                    ],
                    colors.result,
                ),
            ],
        }),
    },
    ...['free', 'hinge', 'slider'].map(
        (mode) =>
            ({
                id: 'ik-' + mode,
                title:
                    '逆运动学 · ' +
                    (
                        { free: '自由 CCD', hinge: '限位铰链', slider: '滑动关节' } as Record<
                            string,
                            string
                        >
                    )[mode],
                category: '高精度与 IK',
                description:
                    '移动目标，真实求解三节骨架。橙色为目标，绿色为求解链；距离与收敛状态来自求解器。',
                apis: [
                    'IK.Skeleton',
                    'IK.Bone',
                    'IK.Joint',
                    'IK.CCDSolver',
                    'IK.TypedConstraint',
                    ...(mode === 'hinge'
                        ? ['IK.HingeConstraint', 'IK.HingeContraint']
                        : mode === 'slider'
                          ? ['IK.SliderConstraint']
                          : []),
                ],
                controls: [numeric('x', '目标 X', 1.5, -3, 3), numeric('y', '目标 Y', 1.5, -2, 3)],
                code: (p) =>
                    `const {v3}=cga;\nconst skeleton=cga.IK.Skeleton.fromPoints([v3(),v3(1,0,0),v3(2,.1,0),v3(3,0,0)]);\n${mode === 'hinge' ? 'skeleton.chain.forEach(b=>b.constraints.push(new cga.IK.HingeConstraint(v3(0,0,1),-Math.PI/3,Math.PI/3)));' : mode === 'slider' ? 'skeleton.chain[0].constraints.push(new cga.IK.SliderConstraint(v3(1,0,0),-.5,.5));' : ''}\nconst target=v3(${n(p, 'x')},${n(p, 'y')},0);\nconst report=new cga.IK.CCDSolver().solve(skeleton,target,{iterations:100,tolerance:1e-4});\nconst points=[skeleton.chain[0].start.position,...skeleton.chain.map(b=>b.end.position)];\nconst result={...report,points,lengths:skeleton.chain.map(b=>b.length)};`,
                expose: ['target'],
                scene: (s) => ({
                    planar: true,
                    drawings: [
                        path(s.result.points, colors.result),
                        cloud(s.result.points, colors.result, '关节'),
                        cloud([s.target], colors.b, '目标'),
                    ],
                }),
                metrics: (s) => ({
                    收敛: s.result.converged,
                    误差: s.result.distance,
                    迭代: s.result.iterations,
                }),
            }) as DemoDefinition,
    ),
    {
        id: 'gis-coordinates',
        title: 'GIS 经纬度与椭球坐标',
        category: 'GIS',
        description:
            '经纬度以度输入，内部使用弧度和米；画布将 ECEF 按地球半径缩放。坐标轴为 X=零经度、Y=东经90°、Z=北极。',
        apis: ['GIS.Cartographic', 'GIS.Ellipsoid', 'GIS.GVec3'],
        controls: [
            numeric('longitude', '经度', 116.4, -180, 180, 1),
            numeric('latitude', '纬度', 39.9, -90, 90, 1),
        ],
        code: (p) =>
            `const {GIS}=cga;\nconst cartographic=GIS.Cartographic.fromDegrees(${n(p, 'longitude')},${n(p, 'latitude')},1000);\nconst point=GIS.Ellipsoid.WGS84.cartographicToCartesian(cartographic);\nconst restored=GIS.GVec3.toCartographic(point);\nconst result={cartographic,point,restored,error:{longitude:restored.longitude-cartographic.longitude,latitude:restored.latitude-cartographic.latitude,height:restored.height-cartographic.height}};`,
        scene: (s) => ({
            drawings: [
                { kind: 'sphere', radius: 2, color: colors.a, opacity: 0.25 },
                cloud([s.result.point.clone().multiplyScalar(2 / 6378137)], colors.b, '地理坐标'),
                path(
                    [[0, 0, 0], s.result.point.clone().multiplyScalar(2 / 6378137)],
                    colors.result,
                ),
            ],
        }),
    },
    {
        id: 'gis-geodesic',
        title: '椭球测地线与跨日期线',
        category: 'GIS',
        description:
            '选择普通、跨日期线或近对跖线路；画布使用椭球表面插值点，距离按 WGS84 米制计算。',
        apis: ['GIS.EllipsoidGeodesic'],
        controls: [
            numeric('fraction', '线路位置', 0.5, 0, 1, 0.01),
            select('route', '线路', '北京—伦敦', ['北京—伦敦', '跨日期线', '近对跖点']),
        ],
        code: (p) =>
            `const {GIS}=cga;\nconst endpoints=${p.route === '跨日期线' ? '[[170,20],[-170,30]]' : p.route === '近对跖点' ? '[[0,0],[179.999,.001]]' : '[[116.4,39.9],[-.1278,51.5074]]'};\nconst [start,end]=endpoints.map(([x,y])=>GIS.Cartographic.fromDegrees(x,y));\nconst line=new GIS.EllipsoidGeodesic(GIS.Ellipsoid.WGS84,start,end);\nconst sampled=Array.from({length:101},(_,i)=>GIS.Ellipsoid.WGS84.cartographicToCartesian(line.interpolateUsingFraction(i/100)).multiplyScalar(2/6378137));\nconst point=GIS.Ellipsoid.WGS84.cartographicToCartesian(line.interpolateUsingFraction(${n(p, 'fraction')})).multiplyScalar(2/6378137);\nconst result={surfaceDistance:line.surfaceDistance,startHeading:line.startHeading,endHeading:line.endHeading,sampled,point};`,
        scene: (s) => ({
            drawings: [
                { kind: 'sphere', radius: 1.99, color: colors.a, opacity: 0.3 },
                path(s.result.sampled, colors.result),
                cloud([s.result.point], colors.b),
            ],
        }),
        metrics: (s) => ({
            表面距离米: s.result.surfaceDistance,
            起始方位角: s.result.startHeading,
        }),
    },
    {
        id: 'gis-tiling',
        title: '地理瓦片划分与定位',
        category: 'GIS',
        description: 'XY 平面显示经纬度网格；改变层级和经度，橙色高亮包含查询位置的瓦片。',
        apis: ['GIS.Rectangle', 'GIS.GeographicTilingScheme', 'GIS.QuadtreeTile'],
        controls: [
            numeric('level', '瓦片层级', 2, 0, 4, 1),
            numeric('longitude', '查询经度', 116, -180, 180, 1),
        ],
        code: (p) =>
            `const {GIS}=cga;\nconst scheme=new GIS.GeographicTilingScheme(),level=${n(p, 'level')};\nconst query=GIS.Cartographic.fromDegrees(${n(p, 'longitude')},30);\nconst tile=scheme.positionToTileXY(query,level);\nconst rectangle=scheme.tileXYToRectangle(tile.x,tile.y,level);\nconst cells=[];for(let y=0;y<scheme.getNumberOfYTilesAtLevel(level);y++)for(let x=0;x<scheme.getNumberOfXTilesAtLevel(level);x++)cells.push(scheme.tileXYToRectangle(x,y,level));\nconst result={tile,rectangle,cells,rootTiles:GIS.QuadtreeTile.createLevelZeroTiles(scheme).length};`,
        expose: ['query'],
        scene: (s) => {
            const ring = (r: any) => [
                [r.west, r.south, 0],
                [r.east, r.south, 0],
                [r.east, r.north, 0],
                [r.west, r.north, 0],
            ];
            return {
                planar: true,
                drawings: [
                    ...s.result.cells.map((r: any) => path(ring(r), colors.muted, true)),
                    path(ring(s.result.rectangle), colors.b, true, '查询瓦片'),
                    cloud([[s.query.longitude, s.query.latitude, 0]], colors.result),
                ],
            };
        },
    },
    {
        id: 'gis-heightmap',
        title: '高程网格与双线性插值',
        category: 'GIS',
        description:
            '使用本地生成的真实高程数据，不依赖外部地形服务器。改变峰值与查询经度，观察椭球表面网格和插值高度。',
        apis: ['GIS.HeightmapTerrainData', 'GIS.EllipsoidTerrainProvider', 'GIS.TerrainProvider'],
        controls: [
            numeric('height', '峰值（米）', 500000, 0, 1000000, 10000),
            numeric('longitude', '查询经度', 0, -20, 20, 1),
        ],
        code: (p) =>
            `const {GIS}=cga;\nconst width=17,height=17,buffer=Array.from({length:width*height},(_,i)=>${n(p, 'height')}*Math.exp(-((i%width-8)**2+(Math.floor(i/width)-8)**2)/20));\nconst rectangle=GIS.Rectangle.fromDegrees(-20,-20,20,20);\nconst data=new GIS.HeightmapTerrainData({buffer,width,height});\nconst geometry=data.createMesh(rectangle);geometry.position=geometry.position.map(v=>v/2000000);\nconst interpolated=data.interpolateHeight(rectangle,cga.toRadians(${n(p, 'longitude')}),0);\nconst point=GIS.GVec3.fromDegrees(${n(p, 'longitude')},0,interpolated).multiplyScalar(1/2000000);\nconst result={geometry,interpolated,point};`,
        scene: (s) => ({
            drawings: [mesh(s.result.geometry), cloud([s.result.point], colors.b, '插值位置')],
        }),
        metrics: (s) => ({
            插值高度米: s.result.interpolated,
            网格三角形: s.result.geometry.index.length / 3,
        }),
    },
    {
        id: 'gis-terrain-provider',
        title: '地形提供器与异步瓦片加载',
        category: 'GIS',
        description:
            '通过注入 fetch 提供本地 JSON 高程瓦片，完整执行 DcTerrainProvider 解析与网格创建。生产环境替换为自己的服务地址即可。',
        apis: ['GIS.DcTerrainProvider'],
        controls: [numeric('height', '瓦片高程', 300000, 0, 800000, 10000)],
        code: (p) =>
            `const {GIS}=cga;\nconst rectangle=GIS.Rectangle.fromDegrees(-30,-30,30,30);\nconst provider=new GIS.DcTerrainProvider({url:'https://terrain.example/{z}/{x}/{y}.json',fetch:async()=>new Response(JSON.stringify({width:3,height:3,buffer:[0,0,0,0,${n(p, 'height')},0,0,0,0]}))});\nconst data=await provider.requestTileGeometry(0,0,0);\nconst result=data.createMesh(rectangle);result.position=result.position.map(v=>v/2000000);`,
        scene: (s) => ({ drawings: [mesh(s.result)] }),
    },
    {
        id: 'gis-globe',
        title: 'Globe 四叉树、加载与拾取',
        category: 'GIS',
        description:
            '在单位球上实际加载零高程地形瓦片，展示分层细分。地球拾取返回参考椭球交点，高程查询单独执行。',
        apis: [
            'GIS.Globe',
            'GIS.QuadtreePrimitive',
            'GIS.GlobeSurfaceTileProvider',
            'GIS.GlobeSurfaceShaderSet',
        ],
        controls: [numeric('level', '细分层级', 1, 0, 2, 1)],
        code: (p) =>
            `const {GIS,v3}=cga;\nconst globe=new GIS.Globe(GIS.Ellipsoid.unitSphere);\nconst parts=[];await globe.update({maximumLevel:${n(p, 'level')},maximumTiles:64,renderTile:tile=>parts.push(tile.mesh)});\nconst hit=globe.pick(new cga.Ray(v3(3,0,0),v3(-1,0,0)));\nconst result={parts,hit,height:globe.getHeight(GIS.Cartographic.fromDegrees(0,0)),tilesLoaded:globe.tilesLoaded};globe.destroy();`,
        scene: (s) => ({
            drawings: [
                ...s.result.parts.map((g: any, i: number) =>
                    mesh(g, i % 2 ? colors.a : colors.result, '瓦片 ' + i),
                ),
                ...(s.result.hit ? [cloud([s.result.hit], colors.b, '拾取点')] : []),
            ],
        }),
        metrics: (s) => ({
            瓦片数: s.result.parts.length,
            已加载: s.result.tilesLoaded,
            高程: s.result.height,
        }),
    },
    {
        id: 'events-layers',
        title: '影像图层排序与事件',
        category: 'GIS',
        description:
            '真实创建两个影像图层，调整可见性与顺序。画布按图层顺序显示色块，事件输出记录集合变化。',
        apis: [
            'EventHandler',
            'GIS.ImageryLayer',
            'GIS.ImageryLayerCollection',
            'GIS.ImageryProvider',
            'GIS.DcImageryProvider',
        ],
        controls: [
            select('top', '置顶图层', 'A', ['A', 'B']),
            select('visible', '图层 A 可见', '是', ['是', '否']),
        ],
        code: (p) =>
            `const {GIS}=cga;\nconst events=[],handler=new cga.EventHandler();handler.once('demo',v=>events.push(v));handler.fire('demo','只触发一次');handler.fire('demo','忽略');\nconst collection=new GIS.ImageryLayerCollection();\ncollection.on('layerAdded',()=>events.push('added'));\nconst a=collection.addImageryProvider(new GIS.DcImageryProvider({url:'https://a.example/{z}/{x}/{y}'})),b=collection.addImageryProvider(new GIS.DcImageryProvider({url:'https://b.example/{z}/{x}/{y}'}));\ncollection.show(a,${p.visible === '是'});collection.move(${p.top === 'A' ? 'a' : 'b'},1);\nconst result={events,layers:[collection.get(0),collection.get(1)].map(l=>({name:l===a?'A':'B',show:l.show}))};collection.removeAll();`,
        scene: (s) => ({
            planar: true,
            drawings: s.result.layers
                .filter((l: any) => l.show)
                .map((l: any, i: number) => ({
                    kind: 'sphere' as const,
                    center: [i * 0.7, i * 0.4, i * 0.5],
                    radius: 1.6,
                    color: l.name === 'A' ? colors.a : colors.b,
                    opacity: 0.6,
                })),
        }),
    },
    {
        id: 'task-processor',
        title: '任务处理器、并发限制与取消',
        category: 'GIS',
        description:
            '异步执行点集变换，第二任务因并发限制暂不接收；销毁任务处理器时，未完成任务明确拒绝。',
        apis: ['GIS.TaskProcessor'],
        controls: [numeric('angle', '异步旋转（度）', 45, -180, 180, 1)],
        code: (p) =>
            `const {v3}=cga;\nconst points=[v3(-2,-1,0),v3(2,-1,0),v3(0,2,0)];\nconst processor=new cga.GIS.TaskProcessor(async input=>cga.rotate(input,v3(0,0,1),cga.toRadians(${n(p, 'angle')}),false),1);\nconst task=processor.scheduleTask(points),busy=processor.scheduleTask(points)===undefined;\nconst transformed=await task;processor.destroy();\nconst cancelled=new cga.GIS.TaskProcessor(()=>new Promise(()=>{}));const pending=cancelled.scheduleTask(null);cancelled.destroy();let cancellation;try{await pending;}catch(error){cancellation=error.message;}\nconst result={points:transformed,busy,cancellation};`,
        expose: ['points'],
        scene: (s) => ({
            planar: true,
            drawings: [path(s.points, colors.a, true), path(s.result.points, colors.result, true)],
        }),
    },
];
