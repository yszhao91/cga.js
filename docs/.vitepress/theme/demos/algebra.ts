import { type DemoDefinition, n, numeric, colors } from './model';
import { cloud, path, shapeDrawing } from './draw';
import { squareCode } from './planar';
export const algebraDemos: DemoDefinition[] = [
    {
        id: 'vector-operations',
        title: '向量点积、叉积、投影与反射',
        category: '数学与数据',
        description: '旋转橙色向量，比较夹角、正交叉积与平面投影。所有箭头均从原点出发。',
        apis: ['Vec2', 'Vec3', 'Vec4', 'v2', 'v3', 'v4', 'angle'],
        controls: [numeric('angle', 'B 方向（度）', 55, 0, 180, 1)],
        code: (p) =>
            `const {v3}=cga;\nconst a=v3(2,0,0),b=v3(2*Math.cos(cga.toRadians(${n(p, 'angle')})),2*Math.sin(cga.toRadians(${n(p, 'angle')})),1);\nconst cross=a.clone().cross(b),projected=b.clone().projectOnPlaneNormal(v3(0,0,1));\nconst reflected=b.clone().reflect(v3(0,1,0));\nconst result={dot:a.dot(b),angle:cga.angle(a,b),cross,projected,reflected,vec2:cga.v2(2,3).length(),vec4:cga.v4(1,2,3,4).length()};`,
        expose: ['a', 'b', 'cross', 'projected', 'reflected'],
        scene: (s) => ({
            drawings: ['a', 'b', 'cross', 'projected', 'reflected'].map((key, i) => ({
                kind: 'arrow' as const,
                points: [[0, 0, 0], s[key].toArray()] as any,
                color: [colors.a, colors.b, colors.result, colors.muted, colors.danger][i],
                label: key,
            })),
        }),
        metrics: (s) => ({ 点积: s.result.dot, 夹角弧度: s.result.angle, 叉积: s.result.cross }),
    },
    {
        id: 'matrix-transform',
        title: '矩阵组合、求逆与四元数插值',
        category: '数学与数据',
        description: '紫色为原轮廓，绿色为组合变换，橙色为四元数球面插值；逆矩阵恢复原坐标。',
        apis: [
            'Mat3',
            'Mat4',
            'm3',
            'm4',
            'Quat',
            'quat',
            'Euler',
            'euler',
            'applyMatrix4',
            'applyQuat',
            'rotate',
            'rotateByUnitVectors',
            'scale',
            'translate',
        ],
        controls: [
            numeric('angle', '旋转（度）', 60, -180, 180, 1),
            numeric('t', '插值参数', 0.5, 0, 1, 0.01),
        ],
        code: (p) =>
            `const {v3}=cga;${squareCode}\nconst q=cga.quat().setFromAxisAngle(v3(0,0,1),cga.toRadians(${n(p, 'angle')}));\nconst matrix=cga.m4().compose(v3(1,0,1),q,v3(0.7,0.7,0.7));\nconst transformed=cga.applyMatrix4(square,matrix,false);\nconst interpolated=cga.applyQuat(square,cga.quat().slerp(q,${n(p, 't')}),false);\nconst restored=cga.applyMatrix4(transformed,matrix.clone().invert(),false);\nconst euler=cga.euler().setFromQuat(q);\nconst result={matrix:matrix.elements,mat3:cga.m3().setFromMat4(matrix).elements,q:q.toArray(),euler,restorationError:Math.max(...restored.map((p,i)=>p.distanceTo(square[i])))};`,
        expose: ['square', 'transformed', 'interpolated'],
        scene: (s) => ({
            drawings: [
                path(s.square, colors.a, true, '原轮廓'),
                path(s.transformed, colors.result, true, '变换后'),
                path(s.interpolated, colors.b, true, '插值旋转'),
            ],
        }),
    },
    {
        id: 'pointset-projection',
        title: '点集投影、镜像与平面识别',
        category: '数学与数据',
        description: '紫色点在平面上方，绿色为有向投影，橙色为关于平面的镜像。',
        apis: [
            'projectOnPlane',
            'reverseOnPlane',
            'recognitionPlane',
            'isInOnePlane',
            'pointsCollinear',
            'boundingBox',
            'clone',
            'vectorCompare',
        ],
        controls: [numeric('height', '点集高度', 2, -3, 3)],
        code: (p) =>
            `const {v3}=cga;\nconst points=[v3(-2,-1,${n(p, 'height')}),v3(2,-1,${n(p, 'height')}),v3(0,2,${n(p, 'height')})];\nconst plane=new cga.Plane(v3(0,0,1),0);\nconst projected=cga.projectOnPlane(points,plane,plane.normal,false),reflected=cga.reverseOnPlane(points,plane,false);\nconst result={recognized:cga.recognitionPlane(points),coplanar:!!cga.isInOnePlane(points),collinear:cga.pointsCollinear(...points),bounds:cga.boundingBox(points),sorted:cga.clone(points).sort(cga.vectorCompare)};`,
        expose: ['points', 'projected', 'reflected', 'plane'],
        scene: (s) => ({
            drawings: [
                ...shapeDrawing(s.plane, colors.muted),
                path(s.points, colors.a, true),
                path(s.projected, colors.result, true),
                path(s.reflected, colors.b, true),
                ...s.points.map((v: any, i: number) => path([v, s.reflected[i]], colors.muted)),
            ],
        }),
    },
    {
        id: 'scalar-functions',
        title: '标量插值、缓动、舍入与幂',
        category: '数学与数据',
        description:
            '紫色为线性，绿色为 smoothstep，橙色为 smootherstep。查询点随参数移动，随机工具的采样结果列在数据中。',
        apis: [
            'sign',
            'approximateEqual',
            'clamp',
            'lerp',
            'smoothstep',
            'smootherstep',
            'randInt',
            'randFloat',
            'isPowerOfTwo',
            'ceilPowerOfTwo',
            'floorPowerOfTwo',
            'toRadians',
            'ToDegrees',
            'toFixed',
            'toFixedAry',
        ],
        controls: [numeric('t', '查询参数', 0.35, 0, 1, 0.01)],
        code: (p) =>
            `const {v3}=cga;\nconst curves=[cga.lerp.bind(null,0,1),x=>cga.smoothstep(x,0,1),x=>cga.smootherstep(x,0,1)].map(f=>Array.from({length:101},(_,i)=>v3(i/25-2,f(i/100)*4-2,0)));\nconst t=${n(p, 't')};\nconst result={linear:cga.lerp(0,1,t),smooth:cga.smoothstep(t,0,1),smoother:cga.smootherstep(t,0,1),clamp:cga.clamp(t*2,0,1),sign:cga.sign(t-.5),approximate:cga.approximateEqual(t,.5),degrees:cga.ToDegrees(cga.toRadians(t*360)),round:cga.toFixed(t/3,3),nested:cga.toFixedAry([[t/3],cga.v3(t/3,0,0)],3),powers:[cga.floorPowerOfTwo(100),cga.ceilPowerOfTwo(100),cga.isPowerOfTwo(128)],random:[cga.randInt(0,10),cga.randFloat(0,1)]};`,
        expose: ['curves'],
        scene: (s, p) => ({
            planar: true,
            drawings: [
                ...s.curves.map((r: any[], i: number) =>
                    path(r, [colors.a, colors.result, colors.b][i]),
                ),
                cloud([[-2 + n(p, 't') * 4, -2 + s.result.smooth * 4, 0]], colors.result, '当前值'),
            ],
        }),
    },
    {
        id: 'array-utilities',
        title: '集合分类、去重与扁平化',
        category: '数学与数据',
        description:
            '调整量化宽度，邻近点归为一组；每组用独立颜色显示。展示通用数组工具与旧 ArrayObject 入口。',
        apis: ['forall', 'flat', 'classify', 'unique', 'ArrayObject'],
        controls: [numeric('width', '分类宽度', 1, 0.5, 2, 0.1)],
        code: (p) =>
            `const {v3}=cga;\nconst points=Array.from({length:21},(_,i)=>v3(i/3-3,Math.sin(i),0));\nconst groups=cga.classify(points,(a,b)=>Math.floor(a.x/${n(p, 'width')})===Math.floor(b.x/${n(p, 'width')}));\nconst duplicates=[1,1,2,3,2];cga.unique(duplicates,(a,b)=>a===b);\nconst array=new cga.ArrayObject();array.push(...points);\nlet visited=0;cga.forall([[1,2],[3]],()=>visited++);\nconst result={groups,unique:duplicates,flat:cga.flat([[1,2],[3]]),visited,cloneLength:array.clone().length};`,
        expose: ['points', 'groups'],
        scene: (s) => ({
            planar: true,
            drawings: s.groups.map((g: any[], i: number) =>
                cloud(g, [colors.a, colors.b, colors.result, colors.danger][i % 4], '分类 ' + i),
            ),
        }),
    },
    {
        id: 'packed-vectors',
        title: '扁平向量数组运算',
        category: '数学与数据',
        description:
            '比较扁平数组的旋转和位移，保留向量分量的正确分组。结果还包含点积、距离、加减乘与去重。',
        apis: ['vecs'],
        controls: [numeric('angle', '旋转（度）', 45, -180, 180, 1)],
        code: (p) =>
            `const {v3,vecs}=cga;\nconst original=[-2,-1,0,2,-1,0,0,2,0],packed=original.slice();\nvecs.rotate(packed,v3(0,0,1),cga.toRadians(${n(p, 'angle')}));vecs.translate(packed,[1,0,0]);\nconst result={points:vecs.numbersToVecs(packed),dot:vecs.dot(1,2,3,4),distance:vecs.distance(1,2,3,4),add:vecs.add(1,2,3,4),sub:vecs.sub(1,2,3,4),mul:vecs.mul(1,2,3,4),unique:vecs.unique([0,0,1,1,0,0],2),ccw:vecs.isCCW(original,3)};`,
        expose: ['original'],
        scene: (s) => ({
            planar: true,
            drawings: [
                path(
                    Array.from({ length: 3 }, (_, i) => s.original.slice(i * 3, i * 3 + 3)),
                    colors.a,
                    true,
                ),
                path(s.result.points, colors.result, true),
            ],
        }),
    },
    {
        id: 'color',
        title: '颜色混合与色彩空间',
        category: '数学与数据',
        description: '混合比例改变球体当前颜色；输出包括数值通道与十六进制表示。',
        apis: ['Color'],
        controls: [numeric('t', '混合比例', 0.4, 0, 1, 0.01)],
        code: (p) =>
            `const a=new cga.Color().setHex(0x6366f1),b=new cga.Color().setHex(0xef8b36);\nconst mixed=a.clone().lerp(b,${n(p, 't')});\nconst result={r:mixed.r,g:mixed.g,b:mixed.b,hex:mixed.getHex()};`,
        scene: (s) => ({
            planar: true,
            drawings: [
                {
                    kind: 'sphere',
                    center: [0, 0, 0],
                    radius: 2,
                    color: '#' + s.result.hex.toString(16).padStart(6, '0'),
                    opacity: 1,
                },
            ],
        }),
    },
];
