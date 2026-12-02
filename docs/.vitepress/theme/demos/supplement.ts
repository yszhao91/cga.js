import { type DemoDefinition, n, numeric, select, colors } from './model';
import { cloud, path, shapeDrawing, witnesses } from './draw';
export const supplementDemos: DemoDefinition[] = [
    {
        id: 'extrude-holes-closed',
        title: '带孔截面与闭合路径扫掠',
        category: '路径与网格',
        description:
            '调节截面厚度，观察内部孔洞。可切换开放/闭合路径；闭合时沿整条环路连接，开放时封住两端而保留截面孔洞。',
        apis: ['extrude'],
        controls: [
            numeric('width', '截面半宽', 0.5, 0.3, 0.8, 0.05),
            select('closed', '路径闭合', '是', ['是', '否']),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst w=${n(p, 'width')},shape=[v3(-w,-w,0),v3(w,-w,0),v3(w,w,0),v3(-w,w,0)],holes=[[v3(-.18,-.18,0),v3(.18,-.18,0),v3(.18,.18,0),v3(-.18,.18,0)]];\nconst route=[v3(-2,-2,0),v3(2,-2,0),v3(2,2,0),v3(-2,2,0)];\nconst result=cga.extrude({shape,holes,path:route,pathClosed:${p.closed === '是'},sealStart:true,sealEnd:true,autoIndex:true});`,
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
                path(s.route, colors.b, p.closed === '是'),
            ],
        }),
    },
    {
        id: 'circle-construction',
        title: '三点圆与两种圆弧构造',
        category: '几何查询',
        description:
            '拖动第三点，比较完整外接圆、经过三点的圆弧，以及指定圆心和端点的有向弧。三点不能共线。',
        apis: [
            'Circle.arc1',
            'Circle.arc2',
            'Circle.setFrom3Points',
            'calcCircleFromThreePoint',
            'circle',
        ],
        controls: [
            numeric('y', '第三点 Y', 2, 0.2, 3),
            select('mode', '构造', '三点弧', ['三点弧', '外接圆', '圆心弧']),
        ],
        code: (p) =>
            `const {v3}=cga;\nconst points=[v3(-2,0,0),v3(2,0,0),v3(0,${n(p, 'y')},0)];\nconst circle=cga.calcCircleFromThreePoint(...points);\nconst arc=${p.mode === '三点弧' ? 'new cga.Circle().arc1(points[0],points[1],points[2])' : p.mode === '圆心弧' ? 'new cga.Circle().arc2(circle.center,points[0],points[2],true,v3(0,0,1))' : 'circle.clone()'};\nconst result={center:arc.center,radius:arc.radius,startAngle:arc.startAngle,lengthAngle:arc.lengthAngle};`,
        expose: ['points', 'arc'],
        scene: (s) => ({
            planar: true,
            drawings: [
                ...shapeDrawing(s.arc),
                cloud(s.points, colors.b, '构造点'),
                cloud([s.arc.center], colors.result, '圆心'),
            ],
        }),
    },
    {
        id: 'numeric-distance',
        title: '数值距离与投影旧入口',
        category: '几何查询',
        description:
            '比较数字分量入口和统一距离查询。Point2Line_Vec3 返回最近点，Point2Line_Number 返回数值距离。',
        apis: [
            'Distance',
            'Distance.Point2Point_Number',
            'Distance.Point2Line_Number',
            'Distance.Point2Line_Vec3',
        ],
        controls: [numeric('y', '查询点 Y', 2, -3, 3)],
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
        title: '影像 URL 模板与真实资源加载',
        category: 'GIS',
        description:
            '注入本地 SVG 响应，完整执行 URL 模板、fetch 与解码流程，并显示得到的影像。没有外部网络依赖，生产环境可传真实瓦片服务。',
        apis: ['GIS.UrlTemplateImageryProvider', 'GIS.ImageryProvider', 'GIS.DcImageryProvider'],
        controls: [numeric('x', '瓦片 X', 1, 0, 3, 1)],
        code: (p) =>
            `const {GIS}=cga;\nlet requestedUrl;\nconst provider=new GIS.UrlTemplateImageryProvider({url:'https://tiles.example/{z}/{x}/{y}.svg',fetch:async url=>{requestedUrl=String(url);return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#6366f1"/><circle cx="${90 + n(p, 'x') * 90}" cy="128" r="60" fill="#06b6a2"/><text x="24" y="40" fill="white" font-size="26">Tile 2/${n(p, 'x')}/1</text></svg>',{headers:{'Content-Type':'image/svg+xml'}});},decodeImage:async blob=>blob});\nconst image=await provider.requestImage(${n(p, 'x')},1,2);\nconst result={requestedUrl,image:'data:image/svg+xml;base64,'+btoa(await image.text()),bytes:image.size};`,
        scene: (s) => ({
            planar: true,
            drawings: [{ kind: 'image', image: s.result.image, label: '真实加载影像' }],
        }),
        metrics: (s) => ({ 请求地址: s.result.requestedUrl, 字节: s.result.bytes }),
    },
    {
        id: 'task-worker',
        title: '真实 Web Worker 与转移缓冲区',
        category: 'GIS',
        description:
            '在浏览器 Worker 中计算点集旋转，通过可转移 ArrayBuffer 返回，结束后销毁 Worker 和 Blob URL。',
        apis: ['GIS.TaskProcessor'],
        browserOnly: true,
        controls: [numeric('angle', 'Worker 旋转（度）', 30, -180, 180, 1)],
        code: (p) =>
            `const workerSource='self.onmessage=({data})=>{const a=new Float64Array(data.parameters.buffer),angle=data.parameters.angle;for(let i=0;i<a.length;i+=3){const x=a[i],y=a[i+1];a[i]=x*Math.cos(angle)-y*Math.sin(angle);a[i+1]=x*Math.sin(angle)+y*Math.cos(angle);}self.postMessage({id:data.id,result:a.buffer},[a.buffer]);};';\nconst url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}));\nconst processor=new cga.GIS.TaskProcessor(url),input=new Float64Array([-2,-1,0,2,-1,0,0,2,0]);\nlet result;try{const buffer=await processor.scheduleTask({buffer:input.buffer,angle:cga.toRadians(${n(p, 'angle')})},[input.buffer]);result={points:cga.vecs.numbersToVecs(new Float64Array(buffer)),transferred:input.byteLength===0};}finally{processor.destroy();URL.revokeObjectURL(url);}`,
        scene: (s) => ({
            planar: true,
            drawings: [
                path(s.result.points, colors.result, true),
                cloud(s.result.points, colors.result),
            ],
        }),
        metrics: (s) => ({ 输入缓冲区已转移: s.result.transferred }),
    },
];
