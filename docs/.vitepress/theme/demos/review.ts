import { type DemoDefinition, n, numeric, select, colors } from './model';
import { cloud, path, mesh, faceMesh } from './draw';
import { seededCode } from './planar';
export const reviewDemos: DemoDefinition[] = [
    {
        id: 'offset-open-caps',
        title: 'Open-path caps and analytic area',
        category: 'Planar algorithms',
        description: 'Compare butt, square and round caps against analytic stroke areas.',
        apis: ['offsetPaths'],
        controls: [
            numeric('angle', 'Direction (deg)', 53, 0, 180, 1),
            numeric('radius', 'Stroke half-width', 1, 0.2, 1.5, 0.1),
            select('cap', 'End cap', 'Square', ['Butt', 'Square', 'Round']),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst angle=cga.toRadians(${n(p, 'angle')}),radius=${n(p, 'radius')};\nconst input=[v3(-1.5,-2,0),v3(-1.5+5*Math.cos(angle),-2+5*Math.sin(angle),0)];\nconst contours=cga.offsetPaths([input],radius,v3(0,0,1),cga.JoinType.Miter,cga.EndType.${p.cap});\nconst area=Math.abs(contours.reduce((sum,r)=>sum+r.reduce((s,p,i)=>s+p.x*r[(i+1)%r.length].y-r[(i+1)%r.length].x*p.y,0)/2,0));\nconst result={contours,area,expected:${p.cap === 'Square' ? '(5+2*radius)*2*radius' : p.cap === 'Butt' ? '5*2*radius' : '5*2*radius+Math.PI*radius*radius'}};`,
        expose: ['input'],
        scene: (s) => ({
            planar: true,
            drawings: [
                path(s.input, colors.a, false, 'Original segment'),
                cloud(s.input, colors.a, 'Original endpoints'),
                ...s.result.contours.map((r: any[]) =>
                    path(r, colors.result, true, 'Stroke boundary'),
                ),
            ],
        }),
        metrics: (s) => ({
            'Computed area': s.result.area,
            'Analytic area': s.result.expected,
            'Absolute difference': Math.abs(s.result.area - s.result.expected),
        }),
    },
    {
        id: 'triangulation-scale',
        title: 'Triangulation at small scales',
        category: 'Planar algorithms',
        description:
            'The normalized view preserves topology; output retains the physical input scale.',
        visualInvariant: 'The normalized view preserves topology while the physical scale changes.',
        apis: ['triangulation'],
        controls: [numeric('exponent', 'Scale exponent (base 10)', -9, -12, 3, 1)],
        code: (p) =>
            `const {v3}=cga;\nconst scale=10**${n(p, 'exponent')};\nconst outer=[v3(0,0,0),v3(4,0,0),v3(4,4,0),v3(0,4,0)].map(p=>p.multiplyScalar(scale));\nconst holes=[[v3(1,1,0),v3(2,1,0),v3(2,2,0),v3(1,2,0)].map(p=>p.multiplyScalar(scale))];\nconst vertices=[...outer,...holes.flat()],indices=cga.triangulation(outer,holes);\nlet normalizedArea=0;for(let i=0;i<indices.length;i+=3){const [a,b,c]=indices.slice(i,i+3).map(j=>vertices[j].clone().divideScalar(scale));normalizedArea+=b.sub(a).cross(c.sub(a)).length()/2;}\nconst result={scale,indices,normalizedArea,triangles:indices.length/3};`,
        expose: ['vertices'],
        scene: (s) => ({
            planar: true,
            drawings: [
                faceMesh(
                    s.vertices.map((p: any) => p.clone().divideScalar(s.result.scale)),
                    Array.from({ length: s.result.indices.length / 3 }, (_, i) =>
                        s.result.indices.slice(i * 3, i * 3 + 3),
                    ),
                    colors.result,
                    'Normalized view',
                ),
            ],
        }),
        metrics: (s) => ({
            'Physical scale': s.result.scale,
            Triangles: s.result.triangles,
            'Normalized area': s.result.normalizedArea,
        }),
    },
    {
        id: 'triangulation-multiple-holes',
        title: 'Concave polygon with multiple holes',
        category: 'Planar algorithms',
        description: 'Move one hole to inspect bridge selection and the returned triangles.',
        apis: ['triangulation', 'Shape.triangulate'],
        controls: [numeric('x', 'Right hole X', 1.5, 1, 2.5, 0.1)],
        code: (p) =>
            `const {v3}=cga;\nconst outer=[v3(-4,-3,0),v3(4,-3,0),v3(4,3,0),v3(1,3,0),v3(1,1,0),v3(-1,1,0),v3(-1,3,0),v3(-4,3,0)];\nconst square=x=>[v3(x-.4,-1.4,0),v3(x+.4,-1.4,0),v3(x+.4,-.4,0),v3(x-.4,-.4,0)];\nconst holes=[square(-2),square(${n(p, 'x')})],vertices=[...outer,...holes.flat()];\nconst result=cga.triangulation(outer,holes);`,
        expose: ['outer', 'holes', 'vertices'],
        scene: (s) => ({
            planar: true,
            drawings: [
                faceMesh(
                    s.vertices,
                    Array.from({ length: s.result.length / 3 }, (_, i) =>
                        s.result.slice(i * 3, i * 3 + 3),
                    ),
                ),
                path(s.outer, colors.a, true, 'Concave boundary'),
                ...s.holes.map((r: any[]) => path(r, colors.b, true, 'Hole')),
            ],
        }),
        metrics: (s) => ({ Vertices: s.vertices.length, Hole: 2, Triangles: s.result.length / 3 }),
    },
    {
        id: 'polygon-topology',
        title: 'Boolean topology and disconnected rings',
        category: 'Planar algorithms',
        description: 'Compare nested, touching, shared-edge and disconnected contours.',
        apis: ['clipPolygons'],
        controls: [
            numeric('x', 'Clip X', 0, -4, 4, 0.25),
            select('operation', 'Operation', 'difference', [
                'intersection',
                'union',
                'difference',
                'xor',
            ]),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst a=[v3(-2,-2,0),v3(2,-2,0),v3(2,2,0),v3(-2,2,0)],x=${n(p, 'x')};\nconst b=[v3(x-1,-1,0),v3(x+1,-1,0),v3(x+1,1,0),v3(x-1,1,0)];\nconst contours=cga.clipPolygons([a],[b],'${p.operation}',v3(0,0,1));\nconst signedArea=r=>r.reduce((s,p,i)=>s+p.x*r[(i+1)%r.length].y-r[(i+1)%r.length].x*p.y,0)/2;\nconst result={contours,filledArea:Math.abs(contours.reduce((s,r)=>s+signedArea(r),0)),holes:contours.filter(r=>signedArea(r)<0).length};`,
        expose: ['a', 'b'],
        scene: (s) => ({
            planar: true,
            drawings: [
                path(s.a, colors.a, true, 'Input A'),
                path(s.b, colors.b, true, 'Input B'),
                ...s.result.contours.map((r: any[]) =>
                    path(r, colors.result, true, 'Output rings'),
                ),
            ],
        }),
        metrics: (s) => ({
            'Filled area': s.result.filledArea,
            'Ring count': s.result.contours.length,
            'Hole count': s.result.holes,
        }),
    },
    {
        id: 'hull-degeneracy',
        title: 'Hull dimension and degenerate inputs',
        category: 'Point clouds and triangulation',
        description:
            'Flatten a cloud or choose collinear and duplicate points to inspect affine dimension.',
        apis: ['convexHull3D'],
        controls: [
            numeric('thickness', '3D thickness', 1, 0, 1, 0.1),
            select('mode', 'Configuration', 'Point cloud', [
                'Point cloud',
                'Collinear',
                'Duplicate points',
            ]),
        ],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=${p.mode === 'Collinear' ? 'Array.from({length:16},(_,i)=>v3(i/3-2,0,0))' : p.mode === 'Duplicate points' ? 'Array.from({length:16},()=>v3())' : `randomPoints(24).map(p=>v3(p.x,p.y,p.z*${n(p, 'thickness')}))`};\nconst result=cga.convexHull3D(points);`,
        expose: ['points'],
        scene: (s) => ({
            drawings: [
                cloud(s.points, colors.a, 'Input point'),
                ...(s.result.faces.length
                    ? [faceMesh(s.result.vertices, s.result.faces, colors.result, 'Hull')]
                    : [path(s.result.vertices, colors.result, false, 'Degenerate hull')]),
            ],
        }),
        metrics: (s) => ({
            'Affine dimension': s.result.dimension,
            Vertices: s.result.vertices.length,
            Faces: s.result.faces.length,
        }),
    },
    {
        id: 'mesh-split-volume',
        title: 'Capped split and volume conservation',
        category: 'Paths and meshes',
        description: 'Separate both halves. Volume is checked only for capped, closed meshes.',
        apis: ['Plane.splitGeometry', 'calculateVolume'],
        controls: [
            numeric('z', 'Cut Z', 1.5, 0.25, 2.75, 0.25),
            select('cap', 'Cap', 'Yes', ['Yes', 'No']),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst shape=[v3(-1,-1,0),v3(1,-1,0),v3(1,1,0),v3(-1,1,0)];\nconst original=cga.extrude({shape,path:[v3(0,0,0),v3(0,0,3)],sealStart:true,sealEnd:true});\nconst split=cga.Plane.splitGeometry(new cga.Plane(v3(0,0,1),${-n(p, 'z')}),original,{cap:${p.cap === 'Yes'}});\nfunction volume(g){const ids=g.index??Array.from({length:g.position.length/3},(_,i)=>i),points=Array.from({length:g.position.length/3},(_,i)=>v3(...g.position.slice(i*3,i*3+3)));return cga.calculateVolume(Array.from({length:ids.length/3},(_,i)=>ids.slice(i*3,i*3+3).map(j=>points[j])));}\nconst result={...split,originalVolume:volume(original),combinedVolume:${p.cap === 'Yes' ? 'volume(split.positive)+volume(split.negative)' : 'null'}};`,
        scene: (s) => ({
            drawings: [
                mesh(
                    {
                        ...s.result.positive,
                        position: s.result.positive.position.map((v: number, i: number) =>
                            i % 3 === 2 ? v + 0.35 : v,
                        ),
                    },
                    colors.a,
                    'Positive side',
                ),
                mesh(
                    {
                        ...s.result.negative,
                        position: s.result.negative.position.map((v: number, i: number) =>
                            i % 3 === 2 ? v - 0.35 : v,
                        ),
                    },
                    colors.b,
                    'Negative side',
                ),
            ],
        }),
        metrics: (s) => ({
            'Original volume': s.result.originalVolume,
            'Total capped volume': s.result.combinedVolume ?? 'Open mesh; not applicable',
            'Volume difference':
                s.result.combinedVolume === null
                    ? 'Not applicable'
                    : s.result.combinedVolume - s.result.originalVolume,
        }),
    },
];
