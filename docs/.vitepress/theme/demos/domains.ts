import { type DemoDefinition, n, numeric, select, colors } from './model';
import { cloud, path, mesh, solidDrawing } from './draw';
export const cubeCode = `function cube(x,y,z,size=2){const r=size/2,points=Array.from({length:8},(_,i)=>new cga.HVec3(x+(i&1?r:-r),y+(i&2?r:-r),z+(i&4?r:-r)));const faces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];return new cga.CSG.BSP(faces.map(f=>new cga.CSG.Polygon(f.map(i=>points[i]))));}`;
export const domainDemos: DemoDefinition[] = [
    ...['union', 'intersect', 'subtract'].map(
        (operation) =>
            ({
                id: 'csg-' + operation,
                title: 'High-precision CSG · ' + operation,
                category: 'Precision and IK',
                description:
                    'Move the second cube. Decimal BSP returns convex, outward-facing solid polygons.',
                apis: ['CSG.BSP', 'CSG.CSG', 'CSG.Polygon', 'CSG.CSGPolygon', 'CSG.Node', 'HVec3'],
                controls: [numeric('x', 'Cube B X', 1, -2.5, 2.5)],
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
                metrics: (s) => ({ 'Output polygons': s.result.faceCount }),
            }) as DemoDefinition,
    ),
    {
        id: 'precision-projection',
        title: 'Decimal vectors and plane projection',
        category: 'Precision and IK',
        description:
            'String coordinates preserve decimal precision; the view shows local differences at a readable scale.',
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
        controls: [numeric('height', 'Local Z', 1, -3, 3)],
        code: (p) =>
            `const a=new cga.HVec3('10000000000000000.1','0','${n(p, 'height')}');\nconst b=new cga.HVec3('10000000000000000.2','0','0');\nconst point=new cga.Robust.Vec('0.1','0.2','${n(p, 'height')}');\nconst plane=new cga.Robust.Plane(new cga.Robust.Vec(0,0,0),new cga.Robust.Vec(0,0,1));\nconst exact=new cga.Decimal('0.1').add('0.2');\nconst result={decimalSum:exact.toString(),oneSeventh:new cga.Decimal(1).div(7).toString(),sqrt2:new cga.Decimal(2).sqrt().toString(),delta:b.clone().sub(a).toJSON(),dot:point.dot(point).toString(),projection:plane.projectPoint(point).toJSON(),signedDistance:plane.signedDistanceTo(point).toString()};`,
        scene: (s, p) => ({
            drawings: [
                cloud([[0.1, 0.2, n(p, 'height')]], colors.a, 'Origin'),
                cloud([[0.1, 0.2, 0]], colors.result, 'Projection'),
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
                    'Inverse kinematics · ' +
                    (
                        { free: 'Free CCD', hinge: 'Hinge limits', slider: 'Slider' } as Record<
                            string,
                            string
                        >
                    )[mode],
                category: 'Precision and IK',
                description: 'Move the target and inspect chain length, error and convergence.',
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
                controls: [
                    numeric('x', 'Target X', 1.5, -3, 3),
                    numeric('y', 'Target Y', 1.5, -2, 3),
                ],
                code: (p) =>
                    `const {v3}=cga;\nconst skeleton=cga.IK.Skeleton.fromPoints([v3(),v3(1,0,0),v3(2,.1,0),v3(3,0,0)]);\n${mode === 'hinge' ? 'skeleton.chain.forEach(b=>b.constraints.push(new cga.IK.HingeConstraint(v3(0,0,1),-Math.PI/3,Math.PI/3)));' : mode === 'slider' ? 'skeleton.chain[0].constraints.push(new cga.IK.SliderConstraint(v3(1,0,0),-.5,.5));' : ''}\nconst target=v3(${n(p, 'x')},${n(p, 'y')},0);\nconst report=new cga.IK.CCDSolver().solve(skeleton,target,{iterations:100,tolerance:1e-4});\nconst points=[skeleton.chain[0].start.position,...skeleton.chain.map(b=>b.end.position)];\nconst result={...report,points,lengths:skeleton.chain.map(b=>b.length)};`,
                expose: ['target'],
                scene: (s) => ({
                    planar: true,
                    drawings: [
                        path(s.result.points, colors.result),
                        cloud(s.result.points, colors.result, 'Joint'),
                        cloud([s.target], colors.b, 'Target'),
                    ],
                }),
                metrics: (s) => ({
                    Converged: s.result.converged,
                    Error: s.result.distance,
                    Iterations: s.result.iterations,
                }),
            }) as DemoDefinition,
    ),
    {
        id: 'gis-coordinates',
        title: 'Geographic and ellipsoid coordinates',
        category: 'GIS',
        description:
            'Inputs use degrees; calculations use radians and meters. ECEF is scaled for display.',
        apis: ['GIS.Cartographic', 'GIS.Ellipsoid', 'GIS.GVec3'],
        controls: [
            numeric('longitude', 'Longitude', 116.4, -180, 180, 1),
            numeric('latitude', 'Latitude', 39.9, -90, 90, 1),
        ],
        code: (p) =>
            `const {GIS}=cga;\nconst cartographic=GIS.Cartographic.fromDegrees(${n(p, 'longitude')},${n(p, 'latitude')},1000);\nconst point=GIS.Ellipsoid.WGS84.cartographicToCartesian(cartographic);\nconst restored=GIS.GVec3.toCartographic(point);\nconst result={cartographic,point,restored,error:{longitude:restored.longitude-cartographic.longitude,latitude:restored.latitude-cartographic.latitude,height:restored.height-cartographic.height}};`,
        scene: (s) => ({
            drawings: [
                { kind: 'sphere', radius: 2, color: colors.a, opacity: 0.25 },
                cloud(
                    [s.result.point.clone().multiplyScalar(2 / 6378137)],
                    colors.b,
                    'Geographic position',
                ),
                path(
                    [[0, 0, 0], s.result.point.clone().multiplyScalar(2 / 6378137)],
                    colors.result,
                ),
            ],
        }),
    },
    {
        id: 'gis-geodesic',
        title: 'Ellipsoid geodesics and date-line crossing',
        category: 'GIS',
        description: 'Sample a WGS84 route, including date-line and nearly antipodal cases.',
        apis: ['GIS.EllipsoidGeodesic'],
        controls: [
            numeric('fraction', 'Route fraction', 0.5, 0, 1, 0.01),
            select('route', 'Route', 'Beijing–London', [
                'Beijing–London',
                'Date line',
                'Nearly antipodal',
            ]),
        ],
        code: (p) =>
            `const {GIS}=cga;\nconst endpoints=${p.route === 'Date line' ? '[[170,20],[-170,30]]' : p.route === 'Nearly antipodal' ? '[[0,0],[179.999,.001]]' : '[[116.4,39.9],[-.1278,51.5074]]'};\nconst [start,end]=endpoints.map(([x,y])=>GIS.Cartographic.fromDegrees(x,y));\nconst line=new GIS.EllipsoidGeodesic(GIS.Ellipsoid.WGS84,start,end);\nconst sampled=Array.from({length:101},(_,i)=>GIS.Ellipsoid.WGS84.cartographicToCartesian(line.interpolateUsingFraction(i/100)).multiplyScalar(2/6378137));\nconst point=GIS.Ellipsoid.WGS84.cartographicToCartesian(line.interpolateUsingFraction(${n(p, 'fraction')})).multiplyScalar(2/6378137);\nconst result={surfaceDistance:line.surfaceDistance,startHeading:line.startHeading,endHeading:line.endHeading,sampled,point};`,
        scene: (s) => ({
            drawings: [
                { kind: 'sphere', radius: 1.99, color: colors.a, opacity: 0.3 },
                path(s.result.sampled, colors.result),
                cloud([s.result.point], colors.b),
            ],
        }),
        metrics: (s) => ({
            'Surface distance (m)': s.result.surfaceDistance,
            'Start heading': s.result.startHeading,
        }),
    },
    {
        id: 'gis-tiling',
        title: 'Geographic tile lookup',
        category: 'GIS',
        description:
            'Change the level and longitude. Orange highlights the tile containing the query.',
        apis: ['GIS.Rectangle', 'GIS.GeographicTilingScheme', 'GIS.QuadtreeTile'],
        controls: [
            numeric('level', 'Tile level', 2, 0, 4, 1),
            numeric('longitude', 'Query longitude', 116, -180, 180, 1),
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
                    path(ring(s.result.rectangle), colors.b, true, 'Query tile'),
                    cloud([[s.query.longitude, s.query.latitude, 0]], colors.result),
                ],
            };
        },
    },
    {
        id: 'gis-heightmap',
        title: 'Heightmap mesh and interpolation',
        category: 'GIS',
        description: 'Local height samples produce an ellipsoid mesh and bilinear height queries.',
        apis: ['GIS.HeightmapTerrainData', 'GIS.EllipsoidTerrainProvider', 'GIS.TerrainProvider'],
        controls: [
            numeric('height', 'Peak (m)', 500000, 0, 1000000, 10000),
            numeric('longitude', 'Query longitude', 0, -20, 20, 1),
        ],
        code: (p) =>
            `const {GIS}=cga;\nconst width=17,height=17,buffer=Array.from({length:width*height},(_,i)=>${n(p, 'height')}*Math.exp(-((i%width-8)**2+(Math.floor(i/width)-8)**2)/20));\nconst rectangle=GIS.Rectangle.fromDegrees(-20,-20,20,20);\nconst data=new GIS.HeightmapTerrainData({buffer,width,height});\nconst geometry=data.createMesh(rectangle);geometry.position=geometry.position.map(v=>v/2000000);\nconst interpolated=data.interpolateHeight(rectangle,cga.toRadians(${n(p, 'longitude')}),0);\nconst point=GIS.GVec3.fromDegrees(${n(p, 'longitude')},0,interpolated).multiplyScalar(1/2000000);\nconst result={geometry,interpolated,point};`,
        scene: (s) => ({
            drawings: [
                mesh(s.result.geometry),
                cloud([s.result.point], colors.b, 'Interpolated position'),
            ],
        }),
        metrics: (s) => ({
            'Interpolated height (m)': s.result.interpolated,
            'Mesh triangles': s.result.geometry.index.length / 3,
        }),
    },
    {
        id: 'gis-terrain-provider',
        title: 'Terrain provider and asynchronous tiles',
        category: 'GIS',
        description:
            'An injected fetch supplies local JSON tiles through the real provider and mesh pipeline.',
        apis: ['GIS.DcTerrainProvider'],
        controls: [numeric('height', 'Tile height', 300000, 0, 800000, 10000)],
        code: (p) =>
            `const {GIS}=cga;\nconst rectangle=GIS.Rectangle.fromDegrees(-30,-30,30,30);\nconst provider=new GIS.DcTerrainProvider({url:'https://terrain.example/{z}/{x}/{y}.json',fetch:async()=>new Response(JSON.stringify({width:3,height:3,buffer:[0,0,0,0,${n(p, 'height')},0,0,0,0]}))});\nconst data=await provider.requestTileGeometry(0,0,0);\nconst result=data.createMesh(rectangle);result.position=result.position.map(v=>v/2000000);`,
        scene: (s) => ({ drawings: [mesh(s.result)] }),
    },
    {
        id: 'gis-globe',
        title: 'Globe quadtree, loading and picking',
        category: 'GIS',
        description:
            'Load terrain tiles on a unit sphere. Picking intersects the reference ellipsoid.',
        apis: [
            'GIS.Globe',
            'GIS.QuadtreePrimitive',
            'GIS.GlobeSurfaceTileProvider',
            'GIS.GlobeSurfaceShaderSet',
        ],
        controls: [numeric('level', 'Subdivision level', 1, 0, 2, 1)],
        code: (p) =>
            `const {GIS,v3}=cga;\nconst globe=new GIS.Globe(GIS.Ellipsoid.unitSphere);\nconst parts=[];await globe.update({maximumLevel:${n(p, 'level')},maximumTiles:64,renderTile:tile=>parts.push(tile.mesh)});\nconst hit=globe.pick(new cga.Ray(v3(3,0,0),v3(-1,0,0)));\nconst result={parts,hit,height:globe.getHeight(GIS.Cartographic.fromDegrees(0,0)),tilesLoaded:globe.tilesLoaded};globe.destroy();`,
        scene: (s) => ({
            drawings: [
                ...s.result.parts.map((g: any, i: number) =>
                    mesh(g, i % 2 ? colors.a : colors.result, 'Tile ' + i),
                ),
                ...(s.result.hit ? [cloud([s.result.hit], colors.b, 'Picked point')] : []),
            ],
        }),
        metrics: (s) => ({
            'Tile count': s.result.parts.length,
            Loaded: s.result.tilesLoaded,
            Height: s.result.height,
        }),
    },
    {
        id: 'events-layers',
        title: 'Imagery ordering and events',
        category: 'GIS',
        description: 'Change layer order and visibility; output records actual collection events.',
        apis: [
            'EventHandler',
            'GIS.ImageryLayer',
            'GIS.ImageryLayerCollection',
            'GIS.ImageryProvider',
            'GIS.DcImageryProvider',
        ],
        controls: [
            select('top', 'Top layer', 'A', ['A', 'B']),
            select('visible', 'Layer A visible', 'Yes', ['Yes', 'No']),
        ],
        code: (p) =>
            `const {GIS}=cga;\nconst events=[],handler=new cga.EventHandler();handler.once('demo',v=>events.push(v));handler.fire('demo','once');handler.fire('demo','ignored');\nconst collection=new GIS.ImageryLayerCollection();\ncollection.on('layerAdded',()=>events.push('added'));\nconst a=collection.addImageryProvider(new GIS.DcImageryProvider({url:'https://a.example/{z}/{x}/{y}'})),b=collection.addImageryProvider(new GIS.DcImageryProvider({url:'https://b.example/{z}/{x}/{y}'}));\ncollection.show(a,${p.visible === 'Yes'});collection.move(${p.top === 'A' ? 'a' : 'b'},1);\nconst result={events,layers:[collection.get(0),collection.get(1)].map(l=>({name:l===a?'A':'B',show:l.show}))};collection.removeAll();`,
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
        title: 'Task concurrency and cancellation',
        category: 'GIS',
        description:
            'Transform points asynchronously and inspect concurrency limits and cancellation.',
        apis: ['GIS.TaskProcessor'],
        controls: [numeric('angle', 'Async rotation (deg)', 45, -180, 180, 1)],
        code: (p) =>
            `const {v3}=cga;\nconst points=[v3(-2,-1,0),v3(2,-1,0),v3(0,2,0)];\nconst processor=new cga.GIS.TaskProcessor(async input=>cga.rotate(input,v3(0,0,1),cga.toRadians(${n(p, 'angle')}),false),1);\nconst task=processor.scheduleTask(points),busy=processor.scheduleTask(points)===undefined;\nconst transformed=await task;processor.destroy();\nconst cancelled=new cga.GIS.TaskProcessor(()=>new Promise(()=>{}));const pending=cancelled.scheduleTask(null);cancelled.destroy();let cancellation;try{await pending;}catch(error){cancellation=error.message;}\nconst result={points:transformed,busy,cancellation};`,
        expose: ['points'],
        scene: (s) => ({
            planar: true,
            drawings: [path(s.points, colors.a, true), path(s.result.points, colors.result, true)],
        }),
    },
];
