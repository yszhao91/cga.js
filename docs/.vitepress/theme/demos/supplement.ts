import { type DemoDefinition, n, numeric, select, colors } from './model';
import { cloud, path, shapeDrawing, witnesses } from './draw';
export const supplementDemos: DemoDefinition[] = [
    {
        id: 'extrude-holes-closed',
        title: 'Hollow profiles and closed sweeps',
        category: 'Paths and meshes',
        description: 'Inspect holes, open or closed paths, profile thickness and end caps.',
        apis: ['extrude'],
        controls: [
            numeric('width', 'Profile half-width', 0.5, 0.3, 0.8, 0.05),
            select('closed', 'Closed path', 'Yes', ['Yes', 'No']),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst w=${n(p, 'width')},shape=[v3(-w,-w,0),v3(w,-w,0),v3(w,w,0),v3(-w,w,0)],holes=[[v3(-.18,-.18,0),v3(.18,-.18,0),v3(.18,.18,0),v3(-.18,.18,0)]];\nconst route=[v3(-2,-2,0),v3(2,-2,0),v3(2,2,0),v3(-2,2,0)];\nconst result=cga.extrude({shape,holes,path:route,pathClosed:${p.closed === 'Yes'},sealStart:true,sealEnd:true,autoIndex:true});`,
        expose: ['route'],
        scene: (s, p) => ({
            drawings: [
                {
                    kind: 'mesh',
                    points: Array.from({ length: s.result.position.length / 3 }, (_, i) =>
                        s.result.position.slice(i * 3, i * 3 + 3),
                    ),
                    indices: s.result.index,
                    color: colors.result,
                    opacity: 0.65,
                },
                path(s.route, colors.b, p.closed === 'Yes'),
            ],
        }),
    },
    {
        id: 'circle-construction',
        title: 'Three-point circles and arc construction',
        category: 'Geometry queries',
        description:
            'Move the third point to compare circumcircles and directed arcs. Points must be non-collinear.',
        apis: [
            'Circle.arc1',
            'Circle.arc2',
            'Circle.setFrom3Points',
            'calcCircleFromThreePoint',
            'circle',
        ],
        controls: [
            numeric('y', 'Third point Y', 2, 0.2, 3),
            select('mode', 'Construction', 'Three-point arc', [
                'Three-point arc',
                'Circumcircle',
                'Center arc',
            ]),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst points=[v3(-2,0,0),v3(2,0,0),v3(0,${n(p, 'y')},0)];\nconst circle=cga.calcCircleFromThreePoint(...points);\nconst arc=${p.mode === 'Three-point arc' ? 'new cga.Circle().arc1(points[0],points[1],points[2])' : p.mode === 'Center arc' ? 'new cga.Circle().arc2(circle.center,points[0],points[2],true,v3(0,0,1))' : 'circle.clone()'};\nconst result={center:arc.center,radius:arc.radius,startAngle:arc.startAngle,lengthAngle:arc.lengthAngle};`,
        expose: ['points', 'arc'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...shapeDrawing(s.arc),
                cloud(s.points, colors.b, 'Construction points'),
                cloud([s.arc.center], colors.result, 'Center'),
            ],
        }),
    },
    {
        id: 'numeric-distance',
        title: 'Numeric distance compatibility entries',
        category: 'Geometry queries',
        description: 'Compare component-based distance helpers with the unified query.',
        apis: [
            'Distance',
            'Distance.Point2Point_Number',
            'Distance.Point2Line_Number',
            'Distance.Point2Line_Vec3',
        ],
        controls: [numeric('y', 'Query Y', 2, -3, 3)],
        code: (p) =>
            `const {v3}=cga;\nconst point=v3(1,${n(p, 'y')},1),origin=v3(-2,0,0),direction=v3(2,0,0);\nconst closest=cga.Distance.Point2Line_Vec3(point,origin,direction);\nconst result={pointDistance:cga.Distance.Point2Point_Number(...point.toArray(),...origin.toArray()),lineDistance:cga.Distance.Point2Line_Number(...point.toArray(),...origin.toArray(),...direction.toArray()),closest,uniform:cga.distance(point,cga.line(origin,origin.clone().add(direction)))};`,
        expose: ['point', 'origin', 'direction'],
        scene: (s) => ({
            drawings: [
                path(
                    [s.origin, s.origin.clone().add(s.direction.clone().multiplyScalar(3))],
                    colors.a,
                ),
                cloud([s.point], colors.b),
                ...witnesses(s.result.uniform),
            ],
        }),
    },
    {
        id: 'gis-imagery',
        title: 'Imagery URL templates and loading',
        category: 'GIS',
        description: 'An injected SVG response exercises the actual fetch and decoding pipeline.',
        apis: ['GIS.UrlTemplateImageryProvider', 'GIS.ImageryProvider', 'GIS.DcImageryProvider'],
        controls: [numeric('x', 'Tile X', 1, 0, 3, 1)],
        code: (p) =>
            `const {GIS}=cga;\nlet requestedUrl;\nconst provider=new GIS.UrlTemplateImageryProvider({url:'https://tiles.example/{z}/{x}/{y}.svg',fetch:async url=>{requestedUrl=String(url);return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#6366f1"/><circle cx="${90 + n(p, 'x') * 90}" cy="128" r="60" fill="#06b6a2"/><text x="24" y="40" fill="white" font-size="26">Tile 2/${n(p, 'x')}/1</text></svg>',{headers:{'Content-Type':'image/svg+xml'}});},decodeImage:async blob=>blob});\nconst image=await provider.requestImage(${n(p, 'x')},1,2);\nconst result={requestedUrl,image:'data:image/svg+xml;base64,'+btoa(await image.text()),bytes:image.size};`,
        scene: (s) => ({
            planar: true,
            drawings: [{ kind: 'image', image: s.result.image, label: 'Loaded imagery' }],
        }),
        metrics: (s) => ({ 'Request URL': s.result.requestedUrl, Bytes: s.result.bytes }),
    },
    {
        id: 'task-worker',
        title: 'Web Worker and transferable buffers',
        category: 'GIS',
        description:
            'Rotate points in a Worker, transfer the buffer and release the Worker and Blob URL.',
        apis: ['GIS.TaskProcessor'],
        browserOnly: true,
        controls: [numeric('angle', 'Worker rotation (deg)', 30, -180, 180, 1)],
        code: (p) =>
            `const workerSource='self.onmessage=({data})=>{const a=new Float64Array(data.parameters.buffer),angle=data.parameters.angle;for(let i=0;i<a.length;i+=3){const x=a[i],y=a[i+1];a[i]=x*Math.cos(angle)-y*Math.sin(angle);a[i+1]=x*Math.sin(angle)+y*Math.cos(angle);}self.postMessage({id:data.id,result:a.buffer},[a.buffer]);};';\nconst url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}));\nconst processor=new cga.GIS.TaskProcessor(url),input=new Float64Array([-2,-1,0,2,-1,0,0,2,0]);\nlet result;try{const buffer=await processor.scheduleTask({buffer:input.buffer,angle:cga.toRadians(${n(p, 'angle')})},[input.buffer]);result={points:cga.vecs.numbersToVecs(new Float64Array(buffer)),transferred:input.byteLength===0};}finally{processor.destroy();URL.revokeObjectURL(url);}`,
        scene: (s) => ({
            planar: true,
            drawings: [
                path(s.result.points, colors.result, true),
                cloud(s.result.points, colors.result),
            ],
        }),
        metrics: (s) => ({ 'Input buffer transferred': s.result.transferred }),
    },
];
