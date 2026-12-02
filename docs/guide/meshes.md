# 路径、网格与渲染适配

0.1.1 中网格算法统一返回 `IGeometry`：`position:number[]`、可选 `index / normal / uv / uv2 / tangent`。索引相对于本次返回顶点，属性数量一致。`BufferGeometry.setFromGeometry` 和 `toGeometryBuffer` 保留已提供属性，userData 为可深拷贝对象。

## 路径与曲线

`Path` 支持空、单点、重复相邻点和闭合末边，`tlen` 为完整里程。`getPointByDistance` 返回点、方向和是否位于节点，距离越界返回 null。`splitAverage` 参数为正整数；闭合输出不重复首点。变换、增删和 reverse 自动刷新里程/方向/标架，直接编辑 `path.array` 或坐标后须调用 `init()`。直线段的法线用稳定的垂直方向补全。

`Curve.catmullRom(points,t,{closed?,alpha?})` 采用 Barry–Goldman 插值，alpha=0/.5/1 分别为均匀/向心/弦长参数。默认向心，开放曲线 t 限定到 [0,1]，闭合曲线周期化。历史名 cutmull 作为别名，sample 生成离散点。

## 扫掠与封口

```ts
import { v3, extrudeNext, JoinType, EndType, Plane } from '@xort/cga';
const mesh = extrudeNext({
    shape:[v3(-1,-1,0),v3(1,-1,0),v3(1,1,0),v3(-1,1,0)],
    path:[v3(),v3(0,0,4),v3(4,0,4)],
    jtType:JoinType.Miter,etType:EndType.Butt,
    sealStart:true,sealEnd:true,enableSmooth:true,smoothAngle:Math.PI/6,
});
const split = Plane.splitGeometry(new Plane(v3(1,0,0),-1),mesh,{cap:true});
```

extrude、extrudeNext、Extrude 类和兼容入口复用同一实现，不修改 shape/path/holes。局部截面默认 XY，扫掠方向为局部 Z；axisPlane 可指定 xy/xz/yz/xyz。up/right 可指定标架，默认沿路径平行移动，闭合链分配剩余扭转。

Square/Bevel 使用角点前后截面，Round 在角点用二次曲线细分路径，Miter 沿平分方向伸展，超过 miterLimit 时回退到倒角。roundSegments 控制离散程度，bevelSize 控制圆角距离（受相邻段长限制）。默认直截面端盖；Square 延长路径，Round 生成缩小截面到极点的圆顶，圆顶端盖限定无孔轮廓。闭合路径连接末段并关闭首尾端盖。

holes 为截面孔洞，内部绕序会统一，端盖用带孔剖分。侧面 UV 使用截面与路径里程；端盖 UV 为面内投影。默认平面法线，enableSmooth 按 smoothAngle 合并相邻方向。autoIndex=false 返回逐三角形非索引数据；旧 index 计数器只累计顶点数量，输出索引仍是局部索引。

路径和截面应避免自交；扫掠并不自动解决路径回折导致的实体自相交。体积计算要求闭合且绕序一致的输入。

平面切割默认保留侧面并插值属性；cap=true 拼接切口环，以 PolyTree 识别孔洞/岛屿并三角剖分封口。开放或非流形切口报错。封口法线朝外，UV 采用平面坐标；可用 tolerance 调整端点拼接精度。`splitPlaneGeometry` 对 BufferGeometry 提供相同行为并复制 userData。

## Three.js 与着色器

```ts
import { GLView, ThreeBSP, BreathLight } from '@xort/cga/three';
import { shaders } from '@xort/cga/shaders';
```

three 为可选 peer，当前适配版本 0.187；主入口不加载渲染器。查看器使用 addons 控件、输出色彩空间、可停止的 setAnimationLoop、ResizeObserver 和 dispose。模型资源属于调用方，移除模型和销毁查看器不会替调用方释放共享模型材质/纹理；查看器自身的控件、后处理、PMREM、画布和监听器在 dispose 中释放。

shaders 提供 cga、common 和 12 个命名噪声字符串。原始文件与各自许可证位于 build/shaders。cga 块要求宿主在前面声明 u_time、u_resolution、u_mouse；common 提供点/线段/最多 100 点路径距离。带 count 的路径接口不依赖哨兵坐标，旧 y<-99 哨兵重载保留。噪声块各自有辅助函数名，分别使用，不能直接无命名空间拼接所有噪声文件。

浏览器示例 `modules.html` 验证 15 组 GLSL 编译、GPU 距离读回、材质和资源释放，可通过 `npm run dev` 访问。
