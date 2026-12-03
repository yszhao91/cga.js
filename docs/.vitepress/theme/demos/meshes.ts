import { type DemoDefinition, n, numeric, select, colors } from './model';
import { cloud, path, mesh, shapeDrawing } from './draw';
export const profileCode = `const profile=[v3(-.6,-.6,0),v3(.6,-.6,0),v3(.6,.6,0),v3(-.6,.6,0)];`;
export const meshDemos: DemoDefinition[] = [
    {
        id: 'curve-catmull',
        title: 'Catmull–Rom curve',
        category: 'Paths and meshes',
        description:
            'Move control points and select a parameterization. Curve and marker use the same interpolation.',
        apis: ['Curve.catmullRom', 'Curve.cutmull', 'Curve.sample'],
        controls: [
            numeric('height', 'Control point Y', 2, -2, 4),
            select('alpha', 'Parameterization', '0.5', ['0', '0.5', '1']),
            numeric('t', 'Curve position', 0.35, 0, 1, 0.01),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst points=[v3(-3,-1,0),v3(-1,${n(p, 'height')},0),v3(1,-1,1),v3(3,1,0)];\nconst options={alpha:${n(p, 'alpha')}};\nconst result={sampled:cga.Curve.sample(points,80,options),point:cga.Curve.catmullRom(points,${n(p, 't')},options),legacy:cga.Curve.cutmull(points,${n(p, 't')},options)};`,
        expose: ['points'],
        scene: (s) => ({
            drawings: [
                path(s.points, colors.a),
                cloud(s.points, colors.a),
                path(s.result.sampled, colors.result),
                cloud([s.result.point], colors.b, 'Curve marker'),
            ],
        }),
    },
    {
        id: 'path-mileage',
        title: 'Path distance, sampling and slicing',
        category: 'Paths and meshes',
        description: 'Locate a point by distance, resample evenly and inspect the path prefix.',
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
        controls: [numeric('fraction', 'Distance fraction', 0.6, 0.05, 1, 0.01)],
        code: (p) =>
            `const {v3}=cga;\nconst route=new cga.Path([v3(-3,-1,0),v3(-1,2,0),v3(1,-1,1),v3(3,1,0)]);\nconst at=route.tlen*${n(p, 'fraction')};\nconst result={length:route.tlen,point:route.getPointByDistancePure(at),sampled:route.splitAverage(12).array,slice:route.splitByFromToDistance(0,at).array,mileages:cga.Path.getPerMileages(route.array)};`,
        expose: ['route'],
        scene: (s) => ({
            drawings: [
                path(s.route.array, colors.a),
                cloud(s.result.sampled, colors.muted),
                path(s.result.slice, colors.result),
                cloud([s.result.point], colors.b, 'Distance marker'),
            ],
        }),
    },
    ...['Miter', 'Round', 'Square'].map(
        (join) =>
            ({
                id: 'extrude-' + join.toLowerCase(),
                title: 'Path sweep · ' + join,
                category: 'Paths and meshes',
                description: 'Sweep a profile along a 3D path. Compare corners and end caps.',
                apis: ['extrude', 'extrudeNext', 'Extrude'],
                controls: [
                    numeric('bend', 'Corner Y', 1, -2, 3),
                    select('end', 'End cap', 'Butt', ['Butt', 'Square', 'Round']),
                ],
                code: (p) =>
                    `const {v3}=cga;${profileCode}\nconst route=[v3(-3,0,0),v3(0,${n(p, 'bend')},0),v3(2,0,2)];\nconst result=cga.extrude({shape:profile,path:route,jtType:cga.JoinType.${join},etType:cga.EndType.${p.end},sealStart:true,sealEnd:true,autoIndex:true});`,
                expose: ['route'],
                scene: (s) => ({
                    drawings: [mesh(s.result), path(s.route, colors.b, false, 'Sweep path')],
                }),
                metrics: (s) => ({
                    Vertices: s.result.position.length / 3,
                    Triangles: (s.result.index?.length ?? s.result.position.length / 3) / 3,
                    UV: s.result.uv.length / 2,
                }),
            }) as DemoDefinition,
    ),
    {
        id: 'link-profiles',
        title: 'Profile linking and caps',
        category: 'Paths and meshes',
        description: 'Link profiles of different sizes and compute the closed mesh volume.',
        apis: [
            'linkSide',
            'linkSides',
            'linkToGeometry',
            'linksToGeometry',
            'toGeometryBuffer',
            'calculateVolume',
        ],
        controls: [numeric('height', 'Upper profile height', 3, 0.5, 5)],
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
        metrics: (s) => ({ Volume: s.volume, Triangles: s.result.index.length / 3 }),
    },
    {
        id: 'legacy-extrusion',
        title: 'Legacy extrusion adapters',
        category: 'Paths and meshes',
        description: 'Compare compatibility entries that call the maintained sweep kernel.',
        apis: ['extrude_obsolete', 'extrudeToGeometryBuffer', 'Extrude.toBufferGeometry'],
        controls: [
            numeric('height', 'Path length', 3, 1, 5),
            select('entry', 'Entry point', 'Extrude', [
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
        title: 'Plane mesh split and caps',
        category: 'Paths and meshes',
        description:
            'Move the plane to inspect both halves, cap contours and interpolated attributes.',
        apis: ['Plane.splitGeometry', 'splitPlaneGeometry'],
        controls: [
            numeric('height', 'Cut height', 1.5, 0.2, 2.8),
            select('cap', 'Cap', 'Yes', ['Yes', 'No']),
        ],
        code: (p) =>
            `const {v3}=cga;${profileCode}\nconst input=cga.extrude({shape:profile,path:[v3(0,0,0),v3(0,0,3)],sealStart:true,sealEnd:true});\nconst plane=new cga.Plane(v3(0,0,1),${-n(p, 'height')});\nconst result=cga.Plane.splitGeometry(plane,input,{cap:${p.cap === 'Yes'}});\nconst bufferResult=cga.splitPlaneGeometry(plane,cga.toGeometryBuffer(input),{cap:${p.cap === 'Yes'}});`,
        expose: ['plane'],
        scene: (s) => ({
            drawings: [
                mesh(s.result.positive, colors.a, 'Positive side'),
                mesh(s.result.negative, colors.b, 'Negative side'),
                ...shapeDrawing(s.plane, colors.muted),
            ],
        }),
        metrics: (s) => ({
            'Positive triangles': s.result.positive.position.length / 9,
            'Negative triangles': s.result.negative.position.length / 9,
        }),
    },
    {
        id: 'plane-polygon-split',
        title: 'Split segments, triangles and convex polygons',
        category: 'Geometry queries',
        description: 'Green and orange show each half. Cut vertices belong to both sides.',
        apis: ['Plane.splitSegment', 'Plane.splitTriangle', 'Plane.splitConvexPolygon'],
        controls: [numeric('x', 'Cut X', 0.2, -2, 2)],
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
        title: 'Compose unordered segment chains',
        category: 'Paths and meshes',
        description: 'Move a segment to connect or separate chains. Inputs remain unchanged.',
        apis: ['compose'],
        controls: [numeric('gap', 'Gap', 0, 0, 1, 0.05)],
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
                        'Chain ' + i,
                    ),
                ),
            ),
        }),
        metrics: (s) => ({
            'Chain count': s.result.length,
            'Chain lengths': s.result.map((c: any[]) => c.length),
        }),
    },
];
