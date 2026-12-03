# 路径、网格与渲染

网格算法返回 `IGeometry`：`position:number[]`，可选 `index / normal / uv / uv2 / tangent`。索引相对于本次返回顶点，各属性数量须匹配；`BufferGeometry.setFromGeometry` 保留已有属性。

## 路径与扫掠

`Path` 支持空、单点及闭合路径，`tlen` 包含闭合末边。`getPointByDistance` 返回点/方向/节点信息，越界返回 `null`。修改方法自动刷新缓存；直接修改坐标或 `path.array` 后需调用 `init()`。

`Curve.catmullRom` 的 alpha 0 / 0.5 / 1 分别为均匀/向心/弦长参数，默认向心。开放参数限定 `[0, 1]`，闭合曲线周期化。

```js
import { v3, extrudeNext, JoinType, EndType, Plane } from '@xort/cga';
const mesh = extrudeNext({
    shape: [v3(-1,-1,0), v3(1,-1,0), v3(1,1,0), v3(-1,1,0)],
    path: [v3(), v3(0,0,4), v3(4,0,4)],
    jtType: JoinType.Miter, etType: EndType.Butt,
    sealStart: true, sealEnd: true,
});
const halves = Plane.splitGeometry(new Plane(v3(1,0,0), -1), mesh, { cap: true });
```

- 扫掠保留输入 shape/path/holes。截面默认 XY，路径方向为局部 Z；平行移动标架在闭合链中分配剩余扭转。
- Miter 超过 `miterLimit` 回退倒角，Round 离散拐角。Square 端盖延长路径，Round 端盖缩小至极点，限定无孔截面。
- 闭合路径连接末段并禁用端盖。带孔封口使用带孔剖分；UV 按截面/路径里程生成，平滑由 `smoothAngle` 控制。
- 路径和截面应避免自交；扫掠不会自动修复实体自交，体积要求闭合且绕序一致。

## 平面切割

`Plane.splitGeometry(plane, geometry, { cap?, tolerance? })` 返回 `positive / negative / common` 网格并插值属性。封口拼接切口环，识别孔洞/岛屿并生成朝外三角形；开放或非流形切口抛错。`splitPlaneGeometry` 适配自有 BufferGeometry 并复制 userData。

## 可选显示适配

```js
import { GLView, ThreeBSP, BreathLight } from '@xort/cga/three';
import { shaders } from '@xort/cga/shaders';
```

单独安装 `three`。GLView 拥有控件、后处理、环境目标、画布与监听器，需调用 `dispose()`；宿主管理模型的几何、材质、纹理及共享资源。

`shaders` 导出 `cga`、`common` 和 12 个噪声块。CGA 块需要宿主提供 `u_time / u_resolution / u_mouse`；噪声块的辅助函数名可能重复，应分别使用。原始 GLSL 与许可位于 `build/shaders`。

[查看网格示例](./playground.md#extrude-holes-closed)。
