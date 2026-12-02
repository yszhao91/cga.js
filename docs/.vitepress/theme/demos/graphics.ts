import { type DemoDefinition, n, numeric, select, colors } from './model';
import { mesh, cloud, path } from './draw';
const noiseExpressions: Record<string, string> = {
    cellular2D: 'cellular(p).x',
    cellular2x2: 'cellular2x2(p).x',
    cellular2x2x2: 'cellular2x2x2(vec3(p,u_phase)).x',
    cellular3D: 'cellular(vec3(p,u_phase)).x',
    classicnoise2D: 'cnoise(p)*0.5+0.5',
    classicnoise3D: 'cnoise(vec3(p,u_phase))*0.5+0.5',
    classicnoise4D: 'cnoise(vec4(p,u_phase,0.5))*0.5+0.5',
    noise2D: 'snoise(p)*0.5+0.5',
    noise3D: 'snoise(vec3(p,u_phase))*0.5+0.5',
    noise3Dgrad: 'snoise(vec3(p,u_phase),gradient)*0.5+0.5',
    noise4D: 'snoise(vec4(p,u_phase,0.5))*0.5+0.5',
    psrdnoise2D: 'psrdnoise(p,vec2(8.0),u_phase).x*0.5+0.5',
};
export const graphicsDemos: DemoDefinition[] = [
    ...Object.entries(noiseExpressions).map(
        ([name, expression]) =>
            ({
                id: 'shader-' + name.toLowerCase(),
                title: 'GLSL 噪声 · ' + name,
                category: 'GLSL 与渲染',
                description:
                    '实际 GPU 编译与渲染此噪声函数，改变频率和相位可直接比较输出。无需外部纹理资源。',
                apis: ['shaders.noise.' + name],
                shader: true,
                controls: [
                    numeric('frequency', '频率', 5, 1, 12, 0.5),
                    numeric('phase', '相位', 0.5, 0, 6, 0.1),
                ],
                code: (p) =>
                    `const fragment='precision highp float; varying vec2 vUv; uniform float u_frequency; uniform float u_phase;\\n'+shaders.noise.${name}+'\\nvoid main(){vec2 p=vUv*u_frequency+vec2(u_phase);vec3 gradient=vec3(0.0);float value=${expression};gl_FragColor=vec4(mix(vec3(0.12,0.16,0.34),vec3(0.4,0.93,0.72),clamp(value,0.0,1.0)),1.0);}';\nconst result={fragment,uniforms:{u_frequency:${n(p, 'frequency')},u_phase:${n(p, 'phase')}}};`,
                scene: (s) => ({
                    planar: true,
                    drawings: [
                        {
                            kind: 'shader',
                            fragment: s.result.fragment,
                            uniforms: s.result.uniforms,
                            label: name,
                        },
                    ],
                }),
                metrics: () => ({ 执行位置: 'WebGL 片元着色器' }),
            }) as DemoDefinition,
    ),
    {
        id: 'shader-distance',
        title: 'GPU 线段距离场',
        category: 'GLSL 与渲染',
        description: 'common.glsl 的 dssps 在线段附近生成距离等值线，移动端点可观察距离场变化。',
        apis: ['shaders.common'],
        shader: true,
        controls: [numeric('height', '端点 Y', 1, -2, 2)],
        code: (p) =>
            `const fragment='precision highp float;varying vec2 vUv;uniform float u_height;\\n'+shaders.common+'\\nvoid main(){vec3 p=vec3((vUv-0.5)*6.0,0.0);int endpoint;float d=dssps(p,vec3(-2.0,-1.0,0.0),vec3(2.0,u_height,0.0),endpoint);float band=0.5+0.5*cos(d*20.0);vec3 color=mix(vec3(0.12,0.16,0.3),vec3(0.1,0.8,0.7),band);color=mix(vec3(1.0),color,smoothstep(0.03,0.08,d));gl_FragColor=vec4(color,1.0);}';\nconst result={fragment,uniforms:{u_height:${n(p, 'height')}}};`,
        scene: (s) => ({
            planar: true,
            drawings: [{ kind: 'shader', ...s.result, label: '线段距离场' }],
        }),
    },
    {
        id: 'shader-cga',
        title: 'CGA 有符号距离场与布尔',
        category: 'GLSL 与渲染',
        description: '直接使用 cga.glsl 的圆形、方形和布尔运算，在 GPU 上显示边界与等值线。',
        apis: ['shaders.cga'],
        shader: true,
        controls: [numeric('shift', '圆形 X', 0, -1, 1, 0.05)],
        code: (p) =>
            `const fragment='precision highp float;varying vec2 vUv;uniform float u_shift;uniform float u_time;uniform vec2 u_resolution;uniform vec2 u_mouse;\\n'+shaders.cga+'\\nvoid main(){vec2 p=(vUv-0.5)*3.0;float d=length(p-vec2(u_shift,0.0))-0.6;float box=max(abs(p.x)-0.7,abs(p.y)-0.45);float result=sDifference(d,box);float stripe=0.5+0.5*cos(result*35.0);vec3 color=mix(vec3(0.15,0.2,0.35),vec3(0.25,0.85,0.65),stripe);gl_FragColor=vec4(mix(vec3(1.0),color,smoothstep(0.0,0.025,abs(result))),1.0);}';\nconst result={fragment,uniforms:{u_shift:${n(p, 'shift')},u_time:0}};`,
        scene: (s) => ({
            planar: true,
            drawings: [{ kind: 'shader', ...s.result, label: 'SDF 布尔' }],
        }),
    },
    {
        id: 'three-bsp',
        title: 'Three.js 网格实体布尔适配',
        category: 'GLSL 与渲染',
        description: 'ThreeBSP 将 Three.js 网格转为高精度 BSP，运算后恢复可绘制 BufferGeometry。',
        apis: ['ThreeBSP'],
        three: true,
        controls: [numeric('x', '第二立方体 X', 0.7, -2, 2)],
        code: (p) =>
            `const a=new THREE.BoxGeometry(2,2,2),b=new THREE.BoxGeometry(2,2,2);b.translate(${n(p, 'x')},.6,.4);\nconst geometry=new adapters.ThreeBSP(a).subtract(new adapters.ThreeBSP(b)).toGeometry();\nconst result={position:Array.from(geometry.getAttribute('position').array),index:geometry.index?Array.from(geometry.index.array):undefined};a.dispose();b.dispose();geometry.dispose();`,
        scene: (s) => ({ drawings: [mesh(s.result)] }),
    },
    {
        id: 'breath-light',
        title: 'BreathLight 呼吸扩散效果',
        category: 'GLSL 与渲染',
        description:
            '控制时间查看实际 BreathLight 对象的环形缩放与透明度变化；也可以使用“自动变化”播放。',
        apis: ['BreathLight'],
        three: true,
        controls: [numeric('time', '时间（毫秒）', 500, 0, 4000, 50)],
        code: (p) =>
            `const light=new adapters.BreathLight(0x06b6a2);light.rotation.x=Math.PI/2;light.update(${n(p, 'time')});\nconst result={rings:light.children.map(r=>({scale:r.scale.x,opacity:r.material.opacity}))};`,
        expose: ['light'],
        scene: (s) => ({
            planar: true,
            drawings: [{ kind: 'object', object: s.light, label: '呼吸光环' }],
        }),
    },
    {
        id: 'diamond-shader',
        title: 'DiamondShader 折射材质',
        category: 'GLSL 与渲染',
        description: '实际 DiamondShader 材质，内置生成六面环境纹理；改变折射率观察球体光学效果。',
        apis: ['DiamondShader'],
        three: true,
        controls: [numeric('ior', '折射率', 2.4, 1.1, 3, 0.05)],
        code: (p) =>
            `const uniforms=THREE.UniformsUtils.clone(adapters.DiamondShader.uniforms);\nconst faces=['#ef8b36','#6366f1','#d1fae5','#334155','#60a5fa','#f9a8d4'].map(color=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=16;const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,16,16);return canvas;});\nconst environment=new THREE.CubeTexture(faces);environment.needsUpdate=true;\nfor(const key of ['envMap','envRefractionMap','tCubeMapNormals'])uniforms[key].value=environment;\nuniforms.sphereMap.value=new THREE.CanvasTexture(faces[0]);\nconst mapCanvas=document.createElement('canvas');mapCanvas.width=256;mapCanvas.height=128;const context=mapCanvas.getContext('2d');const gradient=context.createLinearGradient(0,0,256,128);gradient.addColorStop(0,'#ef8b36');gradient.addColorStop(.5,'#ffffff');gradient.addColorStop(1,'#6366f1');context.fillStyle=gradient;context.fillRect(0,0,256,128);uniforms.sphereMap.value.dispose();uniforms.sphereMap.value=new THREE.CanvasTexture(mapCanvas);\nconst normalFaces=faces.map((_,face)=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=32;const ctx=canvas.getContext('2d'),image=ctx.createImageData(32,32);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const u=(x+.5)/16-1,v=(y+.5)/16-1,dirs=[[1,-v,-u],[-1,-v,u],[u,1,v],[u,-1,-v],[u,-v,1],[-u,-v,-1]],normal=new THREE.Vector3(...dirs[face]).normalize(),i=(y*32+x)*4;image.data[i]=(normal.x*.5+.5)*255;image.data[i+1]=(normal.y*.5+.5)*255;image.data[i+2]=(normal.z*.5+.5)*255;image.data[i+3]=255;}ctx.putImageData(image,0,0);return canvas;});const normalMap=new THREE.CubeTexture(normalFaces);normalMap.needsUpdate=true;uniforms.tCubeMapNormals.value=normalMap;\nuniforms.radius.value=1.5;uniforms.n2.value=${n(p, 'ior')};\nconst sphere=new THREE.Mesh(new THREE.IcosahedronGeometry(1.5,3),new THREE.ShaderMaterial({...adapters.DiamondShader,uniforms}));\nconst result={refractionIndex:uniforms.n2.value,environmentFaces:faces.length};`,
        expose: ['sphere'],
        browserOnly: true,
        scene: (s) => ({ drawings: [{ kind: 'object', object: s.sphere, label: '折射球体' }] }),
    },
    {
        id: 'buffer-geometry',
        title: '网格属性、法线与边界',
        category: 'GLSL 与渲染',
        description:
            '变换自有 BufferGeometry 后重新计算法线、包围盒和包围球；画布展示实际属性数组。',
        apis: [
            'BufferGeometry',
            'BufferAttribute',
            'Float32BufferAttribute',
            'Float64BufferAttribute',
            'Int8BufferAttribute',
            'Int16BufferAttribute',
            'Int32BufferAttribute',
            'Uint8BufferAttribute',
            'Uint8ClampedBufferAttribute',
            'Uint16BufferAttribute',
            'Uint32BufferAttribute',
            'MeshTool',
        ],
        controls: [numeric('angle', '旋转（度）', 40, -180, 180, 1)],
        code: (p) =>
            `const {v3}=cga;\nconst geometry=cga.MeshTool.toGeoBuffer([v3(-2,-1,0),v3(2,-1,0),v3(0,2,0)],[0,1,2]);\ngeometry.rotateY(cga.toRadians(${n(p, 'angle')}));geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();\nconst result={position:Array.from(geometry.getAttribute('position').array),index:Array.from(geometry.index.array),normal:Array.from(geometry.getAttribute('normal').array),bounds:geometry.boundingBox,sphere:geometry.boundingSphere};`,
        scene: (s) => ({ drawings: [mesh(s.result)] }),
    },
    {
        id: 'glview',
        title: 'GLView 渲染与销毁',
        category: 'GLSL 与渲染',
        description:
            '本示例与所有画布都由当前 GLView 驱动。下面另外创建一个离屏视口，实际渲染后读取图像，并立即停止和销毁资源。',
        apis: ['GLView'],
        three: true,
        browserOnly: true,
        controls: [numeric('angle', '立方体旋转（度）', 30, -180, 180, 1)],
        code: (p) =>
            `const host=document.createElement('div');Object.assign(host.style,{width:'256px',height:'256px',position:'fixed',left:'-10000px'});document.body.append(host);\nconst view=new adapters.GLView({container:host,pixelRatio:1});\nconst geometry=new THREE.BoxGeometry(2,2,2),material=new THREE.MeshNormalMaterial(),cube=new THREE.Mesh(geometry,material);cube.rotation.y=cga.toRadians(${n(p, 'angle')});view.add(cube);view.camera.position.set(4,3,5);view.camera.lookAt(0,0,0);view.render();\nconst image=view.domElement.toDataURL();view.stop();view.dispose();view.renderer.forceContextLoss();host.remove();geometry.dispose();material.dispose();\nconst result={image,disposed:true,width:256,height:256};`,
        scene: (s) => ({
            planar: true,
            drawings: [{ kind: 'image', image: s.result.image, label: 'GLView 实际渲染' }],
        }),
        metrics: (s) => ({ 已销毁: s.result.disposed, 图像尺寸: '256 × 256' }),
    },
];
