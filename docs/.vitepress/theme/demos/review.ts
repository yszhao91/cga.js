import { type DemoDefinition, n, numeric, select, colors } from './model';
import { cloud, path, mesh, faceMesh } from './draw';
import { seededCode } from './planar';
export const reviewDemos: DemoDefinition[] = [
    {
        id: 'offset-open-caps',
        title: '斜线描边与端盖对比',
        category: '平面算法',
        description:
            '一条长度为 5 的开放线段。比较平、方、圆端盖；方端盖两端均延伸一个半宽，半宽为 1 时面积应为 14。圆端盖采用离散圆弧，解析面积用于观察近似误差。',
        apis: ['offsetPaths'],
        controls: [
            numeric('angle', '方向（度）', 53, 0, 180, 1),
            numeric('radius', '描边半宽', 1, 0.2, 1.5, 0.1),
            select('cap', '端盖', 'Square', ['Butt', 'Square', 'Round']),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst angle=cga.toRadians(${n(p, 'angle')}),radius=${n(p, 'radius')};\nconst input=[v3(-1.5,-2,0),v3(-1.5+5*Math.cos(angle),-2+5*Math.sin(angle),0)];\nconst contours=cga.offsetPaths([input],radius,v3(0,0,1),cga.JoinType.Miter,cga.EndType.${p.cap});\nconst area=Math.abs(contours.reduce((sum,r)=>sum+r.reduce((s,p,i)=>s+p.x*r[(i+1)%r.length].y-r[(i+1)%r.length].x*p.y,0)/2,0));\nconst result={contours,area,expected:${p.cap === 'Square' ? '(5+2*radius)*2*radius' : p.cap === 'Butt' ? '5*2*radius' : '5*2*radius+Math.PI*radius*radius'}};`,
        expose: ['input'],
        scene: (s) => ({
            planar: true,
            drawings: [
                path(s.input, colors.a, false, '原线段'),
                cloud(s.input, colors.a, '原端点'),
                ...s.result.contours.map((r: any[]) => path(r, colors.result, true, '描边边界')),
            ],
        }),
        metrics: (s) => ({
            计算面积: s.result.area,
            解析面积: s.result.expected,
            绝对差: Math.abs(s.result.area - s.result.expected),
        }),
    },
    {
        id: 'triangulation-scale',
        title: '微小模型单位下的带孔剖分',
        category: '平面算法',
        description:
            '改变模型尺度，剖分的拓扑和归一化面积应保持一致。为方便观察，画布按当前尺度归一化显示；结果中保留真实模型尺度。',
        visualInvariant: '归一化显示应保持拓扑；原始模型尺度字段随参数改变。',
        apis: ['triangulation'],
        controls: [numeric('exponent', '尺度 10 的指数', -9, -12, 3, 1)],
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
                    '归一化显示',
                ),
            ],
        }),
        metrics: (s) => ({
            真实尺度: s.result.scale,
            三角形: s.result.triangles,
            归一化面积: s.result.normalizedArea,
        }),
    },
    {
        id: 'triangulation-multiple-holes',
        title: '凹多边形与多个孔洞',
        category: '平面算法',
        description:
            '一个凹外边界与两个独立孔洞，移动右侧孔洞可观察桥与三角形重排。绿色面是实际剖分结果，孔洞保持空白。',
        apis: ['triangulation', 'Shape.triangulate'],
        controls: [numeric('x', '右侧孔洞 X', 1.5, 1, 2.5, 0.1)],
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
                path(s.outer, colors.a, true, '凹外轮廓'),
                ...s.holes.map((r: any[]) => path(r, colors.b, true, '孔洞')),
            ],
        }),
        metrics: (s) => ({ 顶点: s.vertices.length, 孔洞: 2, 三角形: s.result.length / 3 }),
    },
    {
        id: 'polygon-topology',
        title: '布尔运算的孔洞、共边和分离轮廓',
        category: '平面算法',
        description:
            '切换嵌套、接触、共边和分离位置，比较同一运算在不同拓扑关系下的结果。轮廓数包含孔洞。',
        apis: ['clipPolygons'],
        controls: [
            numeric('x', '裁剪轮廓 X', 0, -4, 4, 0.25),
            select('operation', '运算', 'difference', [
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
                path(s.a, colors.a, true, '输入 A'),
                path(s.b, colors.b, true, '输入 B'),
                ...s.result.contours.map((r: any[]) => path(r, colors.result, true, '输出轮廓')),
            ],
        }),
        metrics: (s) => ({
            填充面积: s.result.filledArea,
            轮廓数: s.result.contours.length,
            孔洞数: s.result.holes,
        }),
    },
    {
        id: 'hull-degeneracy',
        title: '凸包维度与退化输入',
        category: '点云与剖分',
        description:
            '将同一批点从三维逐渐压成平面，或切换共线和重复点配置，观察返回维度与几何结果。',
        apis: ['convexHull3D'],
        controls: [
            numeric('thickness', '三维厚度', 1, 0, 1, 0.1),
            select('mode', '配置', '点云', ['点云', '共线', '重复点']),
        ],
        code: (p) =>
            `const {v3}=cga;${seededCode}\nconst points=${p.mode === '共线' ? 'Array.from({length:16},(_,i)=>v3(i/3-2,0,0))' : p.mode === '重复点' ? 'Array.from({length:16},()=>v3())' : `randomPoints(24).map(p=>v3(p.x,p.y,p.z*${n(p, 'thickness')}))`};\nconst result=cga.convexHull3D(points);`,
        expose: ['points'],
        scene: (s) => ({
            drawings: [
                cloud(s.points, colors.a, '输入点'),
                ...(s.result.faces.length
                    ? [faceMesh(s.result.vertices, s.result.faces, colors.result, '凸包')]
                    : [path(s.result.vertices, colors.result, false, '退化凸包')]),
            ],
        }),
        metrics: (s) => ({
            仿射维度: s.result.dimension,
            顶点: s.result.vertices.length,
            面: s.result.faces.length,
        }),
    },
    {
        id: 'mesh-split-volume',
        title: '切割封口与体积守恒',
        category: '路径与网格',
        description:
            '分开显示切割两半，检查封口后的总体积。未封口网格不具有闭合体积，因此不显示体积校验值。',
        apis: ['Plane.splitGeometry', 'calculateVolume'],
        controls: [
            numeric('z', '切割 Z', 1.5, 0.25, 2.75, 0.25),
            select('cap', '封口', '是', ['是', '否']),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst shape=[v3(-1,-1,0),v3(1,-1,0),v3(1,1,0),v3(-1,1,0)];\nconst original=cga.extrude({shape,path:[v3(0,0,0),v3(0,0,3)],sealStart:true,sealEnd:true});\nconst split=cga.Plane.splitGeometry(new cga.Plane(v3(0,0,1),${-n(p, 'z')}),original,{cap:${p.cap === '是'}});\nfunction volume(g){const ids=g.index??Array.from({length:g.position.length/3},(_,i)=>i),points=Array.from({length:g.position.length/3},(_,i)=>v3(...g.position.slice(i*3,i*3+3)));return cga.calculateVolume(Array.from({length:ids.length/3},(_,i)=>ids.slice(i*3,i*3+3).map(j=>points[j])));}\nconst result={...split,originalVolume:volume(original),combinedVolume:${p.cap === '是' ? 'volume(split.positive)+volume(split.negative)' : 'null'}};`,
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
                    '正侧',
                ),
                mesh(
                    {
                        ...s.result.negative,
                        position: s.result.negative.position.map((v: number, i: number) =>
                            i % 3 === 2 ? v - 0.35 : v,
                        ),
                    },
                    colors.b,
                    '负侧',
                ),
            ],
        }),
        metrics: (s) => ({
            原体积: s.result.originalVolume,
            封口后总体积: s.result.combinedVolume ?? '未封口，不适用',
            体积差:
                s.result.combinedVolume === null
                    ? '不适用'
                    : s.result.combinedVolume - s.result.originalVolume,
        }),
    },
];
