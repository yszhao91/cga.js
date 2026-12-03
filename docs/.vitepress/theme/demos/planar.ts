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
                    'Polygon ' +
                    {
                        intersection: 'intersection',
                        union: 'union',
                        difference: 'difference',
                        xor: 'XOR',
                    }[operation],
                category: 'Planar algorithms',
                description: 'Move the clip ring. Green shows every output ring, including holes.',
                apis: ['clipPolygons'],
                controls: [numeric('shift', 'Clip X', 1, -4, 4)],
                code: (p) =>
                    `const {v3}=cga;${squareCode}\nconst clip=[v3(-1+${n(p, 'shift')},-1,0),v3(1+${n(p, 'shift')},-1,0),v3(1+${n(p, 'shift')},3,0),v3(-1+${n(p, 'shift')},3,0)];\nconst result=cga.clipPolygons([square],[clip],'${operation}',v3(0,0,1));`,
                expose: ['square', 'clip'],
                scene: (s) => ({
                    planar: true,
                    drawings: [
                        path(s.square, colors.a, true, 'Input A'),
                        path(s.clip, colors.b, true, 'Input B'),
                        ...s.result.flatMap((r: any[]) => ring(r, colors.result, 'Boolean result')),
                    ],
                }),
                metrics: (s) => ({
                    'Output ring count': s.result.length,
                    'Output vertices': s.result.reduce(
                        (sum: number, r: any[]) => sum + r.length,
                        0,
                    ),
                }),
            }) as DemoDefinition,
    ),
    ...(['Miter', 'Round', 'Square'] as const).map(
        (join) =>
            ({
                id: 'offset-' + join.toLowerCase(),
                title: 'Polygon offset · ' + join,
                category: 'Planar algorithms',
                description:
                    'Positive offsets expand; negative offsets shrink. Compare join styles.',
                apis: ['offsetPaths', 'Polygon.offset', 'Polyline.OffsetPaths'],
                controls: [numeric('delta', 'Offset distance', 0.5, -1.8, 2)],
                code: (p) =>
                    `const {v3}=cga;\nconst input=[v3(-2,-1,0),v3(0,-2,0),v3(2,0,0),v3(0,2,0),v3(-1,0,0)];\nconst result=cga.offsetPaths([input],${n(p, 'delta')},v3(0,0,1),cga.JoinType.${join},cga.EndType.etClosedPolygon);`,
                expose: ['input'],
                scene: (s) => ({
                    planar: true,
                    drawings: [
                        path(s.input, colors.a, true, 'Original outline'),
                        ...s.result.flatMap((r: any[]) => ring(r, colors.result, 'Offset contour')),
                    ],
                }),
                metrics: (s) => ({ 'Ring count': s.result.length }),
            }) as DemoDefinition,
    ),
    {
        id: 'polyline-offset',
        title: 'Open polyline stroke and corners',
        category: 'Planar algorithms',
        description: 'Change the stroke width to compare offset contours and rounded corners.',
        apis: ['Polyline.offset', 'Polyline.corner'],
        controls: [numeric('width', 'Stroke half-width', 0.4, 0.05, 1.2)],
        code: (p) =>
            `const {v3}=cga;\nconst input=new cga.Polyline([v3(-3,-1,0),v3(-1,1,0),v3(1,-1,0),v3(3,1,0)],v3(0,0,1));\nconst outline=input.offset(${n(p, 'width')},v3(0,0,1),cga.EndType.Round,cga.JoinType.Round);\nconst rounded=input.corner(${n(p, 'width')},v3(0,0,1));\nconst result={outline:outline.array,rounded:rounded.array};`,
        expose: ['input'],
        scene: (s) => ({
            planar: true,
            drawings: [
                path(s.input.array, colors.a, false, 'Original polyline'),
                path(s.result.outline, colors.result, true, 'Stroke'),
                path(s.result.rounded, colors.b, false, 'Rounded corner'),
            ],
        }),
    },
    {
        id: 'polygon-clean',
        title: 'Ring cleanup and simplification',
        category: 'Planar algorithms',
        description: 'Increase tolerance to compare dense inputs with cleaned geometry.',
        apis: ['cleanPolygon', 'simplifyPointList', 'Polyline.CleanPolygon'],
        controls: [numeric('tolerance', 'Cleanup tolerance', 0.12, 0.01, 0.7, 0.01)],
        code: (p) =>
            `const {v3}=cga;\nconst input=Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2;const radius=2+0.08*Math.sin(i*1.7);return v3(radius*Math.cos(a),radius*Math.sin(a),0);});\nconst result=cga.cleanPolygon(input,${n(p, 'tolerance')},v3(0,0,1));\nconst simplified=cga.simplifyPointList(input.map(p=>p.clone()),${n(p, 'tolerance')},0.12);`,
        expose: ['input', 'simplified'],
        scene: (s) => ({
            planar: true,
            drawings: [
                cloud(s.input, colors.muted, 'Original points'),
                path(s.result, colors.result, true, 'Cleaned'),
                cloud(s.result, colors.result, 'Retained points'),
            ],
        }),
        metrics: (s) => ({
            'Original point count': s.input.length,
            'Cleaned point count': s.result.length,
            'Simplified point count': s.simplified.length,
        }),
    },
    {
        id: 'polygon-simplify',
        title: 'Self-intersecting polygon cleanup',
        category: 'Planar algorithms',
        description: 'Even-odd filling converts the crossing contour into simple output rings.',
        apis: ['simplifyPolygon', 'Polyline.SimplifyPolygon'],
        controls: [numeric('cross', 'Crossing position', 0.5, -1, 1)],
        code: (p) =>
            `const {v3}=cga;\nconst input=[v3(-2,-2,0),v3(2,2,0),v3(-2,2,0),v3(2,-2,0),v3(${n(p, 'cross')},-2.5,0)];\nconst result=cga.simplifyPolygon(input,v3(0,0,1));`,
        expose: ['input'],
        scene: (s) => ({
            planar: true,
            drawings: [
                path(s.input, colors.a, true, 'Self-intersecting input'),
                ...s.result.flatMap((r: any[]) => ring(r, colors.result, 'Simple ring')),
            ],
        }),
    },
    {
        id: 'polygon-containment',
        title: 'Containment and distance with holes',
        category: 'Planar algorithms',
        description:
            'Move a point through the filled region and holes. Ring boundaries belong to the surface.',
        apis: [
            'Polygon.containsPoint',
            'Polygon.containPoint',
            'Shape.containsPoint',
            'Shape.triangulate',
            'Shape.toGeometry',
            'Shape.toBufferGeometry',
        ],
        controls: [numeric('x', 'Test X', 0, -3, 3)],
        code: (p) =>
            `const {v3}=cga;${squareCode}\nconst hole=[v3(-0.7,-0.7,0),v3(0.7,-0.7,0),v3(0.7,0.7,0),v3(-0.7,0.7,0)];\nconst shape=new cga.Shape(square,[hole],v3(0,0,1));\nconst point=v3(${n(p, 'x')},0.2,0);\nconst result={inside:shape.containsPoint(point),...shape.queryDistance(point),triangles:shape.triangulate().length/3};`,
        expose: ['shape', 'point'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...shapeDrawing(s.shape, colors.a, 'Filled surface with holes'),
                cloud([s.point], s.result.inside ? colors.result : colors.danger, 'Test point'),
                ...witnesses(s.result),
            ],
        }),
        metrics: (s) => ({
            Contains: s.result.inside,
            Distance: s.result.distance,
            'Triangle count': s.result.triangles,
        }),
    },
    {
        id: 'triangulation',
        title: 'Triangulation with holes and projection',
        category: 'Planar algorithms',
        description:
            'Change the hole size and plane angle. Green edges show actual triangle indices.',
        apis: ['triangulation', 'MeshTool.trianglutionToGeometryBuffer'],
        controls: [
            numeric('hole', 'Hole half-width', 0.7, 0.1, 1.5),
            numeric('tilt', 'X tilt (deg)', 0, 0, 90, 1),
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
                    'Triangles',
                ),
                path(s.boundary, colors.a, true, 'Boundary'),
                ...s.holes.map((r: any[]) => path(r, colors.b, true, 'Hole')),
            ],
        }),
        metrics: (s) => ({ Vertices: s.vertices.length, Triangles: s.result.length / 3 }),
    },
    {
        id: 'convex-hull',
        title: 'Planar convex hull',
        category: 'Point clouds and triangulation',
        description: 'Change the seeded point count to inspect the monotone-chain hull.',
        apis: ['convexHull', 'ConvexHull'],
        controls: [numeric('count', 'Point count', 32, 8, 100, 1)],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=randomPoints(${n(p, 'count')}).map(p=>p.set(p.x,p.y,0));\nconst result=cga.convexHull(points,v3(0,0,1));\nconst classHull=new cga.ConvexHull(points,{planeNormal:v3(0,0,1)}).hull;`,
        expose: ['points'],
        scene: (s) => ({
            planar: true,
            drawings: [cloud(s.points, colors.a), ...ring(s.result, colors.result, 'Hull')],
        }),
        metrics: (s) => ({
            'Input point count': s.points.length,
            'Hull vertices': s.result.length,
        }),
    },
    {
        id: 'convex-hull-3d',
        title: '3D convex hull',
        category: 'Point clouds and triangulation',
        description: 'Inspect the point cloud and outward hull faces.',
        apis: ['convexHull3D'],
        controls: [numeric('count', 'Point count', 24, 8, 80, 1)],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=randomPoints(${n(p, 'count')});\nconst result=cga.convexHull3D(points);`,
        expose: ['points'],
        scene: (s) => ({
            drawings: [
                cloud(s.points, colors.a),
                faceMesh(s.result.vertices, s.result.faces, colors.result, '3D hull'),
            ],
        }),
        metrics: (s) => ({
            'Affine dimension': s.result.dimension,
            'Hull vertices': s.result.vertices.length,
            'Triangle faces': s.result.faces.length,
        }),
    },
    {
        id: 'closest-pair',
        title: 'Closest pair in 3D',
        category: 'Point clouds and triangulation',
        description: 'Green connects the nearest pair; results retain original point indices.',
        apis: ['closestPair'],
        controls: [numeric('count', 'Point count', 40, 8, 150, 1)],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=randomPoints(${n(p, 'count')});\nconst result=cga.closestPair(points);`,
        expose: ['points'],
        scene: (s) => ({ drawings: [cloud(s.points, colors.a), ...witnesses(s.result)] }),
        metrics: (s) => ({
            'Point count': s.points.length,
            'Nearest distance': s.result.distance,
            'Original indices': s.result.parameters,
        }),
    },
    ...(['Delaunay', 'Delaunator', 'DelaunaySlow'] as const).map(
        (type) =>
            ({
                id: 'delaunay-' + type.toLowerCase(),
                title: 'Delaunay triangulation · ' + type,
                category: 'Point clouds and triangulation',
                description:
                    'Each entry triangulates the same seeded XY points without mutating them.',
                apis: [type, `${type}.from`, `${type}.fromVecs`, `${type}.triangulation`],
                controls: [numeric('count', 'Point count', 24, 6, 60, 1)],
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
                            'Triangulation',
                        ),
                        cloud(s.points, colors.a),
                    ],
                }),
                metrics: (s) => ({
                    'Point count': s.points.length,
                    Triangles: s.result.length / 3,
                }),
            }) as DemoDefinition,
    ),
    {
        id: 'voronoi',
        title: 'Voronoi cells and neighbors',
        category: 'Point clouds and triangulation',
        description: 'Move the query point to inspect clipped cells and nearest-site neighbors.',
        apis: [
            'Delaunay.voronoi',
            'Delaunay.find',
            'Delaunay.neighbors',
            'Voronoi.cellPolygons',
            'Voronoi.cellPolygon',
            'Voronoi.contains',
            'Voronoi.neighbors',
        ],
        controls: [numeric('x', 'Query X', 0, -3, 3), numeric('count', 'Site count', 14, 4, 30, 1)],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=randomPoints(${n(p, 'count')}).map(p=>p.set(p.x,p.y,0));\nconst d=cga.Delaunay.from(points.flatMap(p=>[p.x,p.y]));\nconst voronoi=d.voronoi([-4,-4,4,4]);\nconst query=v3(${n(p, 'x')},0.5,0);\nconst nearest=d.find(query.x,query.y);\nconst result={cells:[...voronoi.cellPolygons()],nearest,neighbors:[...d.neighbors(nearest)]};`,
        expose: ['points', 'query'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...s.result.cells.map((r: number[][]) =>
                    path(r, colors.muted, true, 'Voronoi cells'),
                ),
                cloud(s.points, colors.a, 'Sites'),
                cloud([s.query], colors.b, 'Query point'),
                ...s.result.neighbors.map((i: number) =>
                    path(
                        [s.points[s.result.nearest], s.points[i]],
                        colors.result,
                        false,
                        'Neighbors',
                    ),
                ),
            ],
        }),
        metrics: (s) => ({
            'Cell count': s.result.cells.length,
            'Nearest site': s.result.nearest,
            Neighbors: s.result.neighbors,
        }),
    },
];
