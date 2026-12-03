# cga.js

[English](readme.md) · [简体中文](README_zh-CN.md)

**JavaScript / TypeScript 计算几何库。** 用统一数据结构计算距离、最近点、相交、多边形布尔、剖分、点云和路径网格，并提供高精度 CSG、IK、GIS 与可选 Three.js / GLSL 适配。

[![npm](https://img.shields.io/npm/v/%40xort%2Fcga)](https://www.npmjs.com/package/@xort/cga) [![CI](https://github.com/yszhao91/cga.js/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/yszhao91/cga.js/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[快速开始](#安装与快速开始) · [在线演示](https://yszhao91.github.io/cga.js/zh/guide/playground.html) · [真实图册](https://yszhao91.github.io/cga.js/zh/guide/gallery.html) · [API](https://yszhao91.github.io/cga.js/zh/guide/api.html) · [复审与路线图](docs/zh/guide/review-0.1.3.md) · [贡献](CONTRIBUTING.md)

<!-- release-status:start -->
本轮发行版本 **0.1.5**：修正 npm 默认 README 的选择，英文为默认介绍与文档语言，同时提供独立中文版本；全部计算算法使用内部 TypeScript、核心零运行时依赖；丰富 README、真实截图和演示；修复方端盖、微小尺度剖分与非法轮廓校验。npm latest、发布标签和线上部署的实际状态见[发布记录](https://yszhao91.github.io/cga.js/zh/release-status.html)。版本按发布递增，提交和授权重试不重复升版。
<!-- release-status:end -->

## 看看实际效果

图片由当前项目在真实浏览器中计算并截取。点击可操作对应场景；图册还保留带控件、图例和计算结果的完整截图。

| 几何距离与最近点 | 凹多边形和多个孔洞 |
| --- | --- |
| [![胶囊体与三角形距离](https://yszhao91.github.io/cga.js/images/demos/geometry-distance.jpg)](https://yszhao91.github.io/cga.js/zh/guide/playground.html#geometry-distance?a=Capsule&b=Triangle&ax=0.5&ay=3&az=1) | [![凹轮廓与多孔三角剖分](https://yszhao91.github.io/cga.js/images/demos/triangulation-multiple-holes.jpg)](https://yszhao91.github.io/cga.js/zh/guide/playground.html#triangulation-multiple-holes) |
| **带孔截面与路径扫掠** | **高精度实体布尔** |
| [![带孔闭合路径扫掠](https://yszhao91.github.io/cga.js/images/demos/extrude-holes-closed.jpg)](https://yszhao91.github.io/cga.js/zh/guide/playground.html#extrude-holes-closed?width=0.65) | [![高精度 CSG 差集](https://yszhao91.github.io/cga.js/images/demos/csg-subtract.jpg)](https://yszhao91.github.io/cga.js/zh/guide/playground.html#csg-subtract?x=0.5) |
| **带约束的逆运动学** | **GIS 球面瓦片** |
| [![铰链约束 IK](https://yszhao91.github.io/cga.js/images/demos/ik-hinge.jpg)](https://yszhao91.github.io/cga.js/zh/guide/playground.html#ik-hinge?x=1.5&y=2) | [![GIS 球面瓦片网格](https://yszhao91.github.io/cga.js/images/demos/gis-globe.jpg)](https://yszhao91.github.io/cga.js/zh/guide/playground.html#gis-globe?level=2) |

**94 个可操作案例 · 184 个公开入口映射 · 15 类几何体的 225 种有序组合。** 这些数字描述案例和入口覆盖，公有方法的逐项演示另见[方法级清单](docs/zh/guide/method-coverage.md)，数值正确性由解析、随机和退化测试验证。

[查看全部 14 组真实预览](https://yszhao91.github.io/cga.js/zh/guide/gallery.html) · [带参数的案例目录](docs/zh/guide/demo-coverage.md) · [截图复现方法](#开发与验证)

## 安装与快速开始

```sh
npm install @xort/cga
```

### 距离、最近点和参数

```js
// example:distance
import { v3, segment, distance, intersects } from '@xort/cga';

const point = v3(1, 2, 0);
const edge = segment(v3(0, 0, 0), v3(4, 0, 0));
const result = distance(point, edge);

console.log(result.distance);                 // 2
console.log(result.distanceSqr);              // 4
console.log(result.closests.map(p => p.toArray())); // [[1, 2, 0], [1, 0, 0]]
console.log(result.parameters);               // [0, 0.25]
console.log(intersects(point, edge));         // false
console.log(point.queryDistance(edge).distance); // 2
```

`distance(a, b)`、`a.queryDistance(b)` 返回相同结果契约。`Vec3.distanceTo(otherPoint)` 则返回点间距离数字。

### CommonJS

```js
// example:commonjs
const { v3, segment, distance } = require('@xort/cga');
const result = distance(v3(1, 2, 0), segment(v3(), v3(4, 0, 0)));
console.log(result.distance); // 2
```

### 克隆和序列化

```js
// example:serialization
import { Triangle, geometryFromJSON, v3 } from '@xort/cga';

const original = new Triangle(v3(), v3(2, 0, 0), v3(0, 2, 0));
const clone = original.clone();
const restored = geometryFromJSON(JSON.parse(JSON.stringify(original)));
original[0].x = 3;
console.log(clone[0].x, restored[0].x); // 0, 0：坐标相互独立
```

### 自有 TypeScript 多边形内核

```js
// example:polygon
import { v3, triangulation, clipPolygons } from '@xort/cga';

const outer = [v3(-2,-2,0), v3(2,-2,0), v3(2,2,0), v3(-2,2,0)];
const hole = [v3(-.5,-.5,0), v3(.5,-.5,0), v3(.5,.5,0), v3(-.5,.5,0)];
const vertices = [...outer, ...hole];
const indices = triangulation(outer, [hole]);
console.log(vertices.length, indices.length / 3); // 8 顶点、8 三角形

const contours = clipPolygons([outer], [hole], 'difference', v3(0,0,1));
console.log(contours.length); // 2：外边界和孔洞，绕序相反
```

剖分、裁剪、偏移、清理均由本项目维护的 TypeScript 内核实现。输入限制、精度和复杂度见[多边形内核说明](docs/zh/guide/polygon-kernels.md)。

## 算法与示例导航

| 范围 | 可操作示例 | 关键能力 |
| --- | --- | --- |
| 几何查询 | [距离与求交](https://yszhao91.github.io/cga.js/zh/guide/playground.html#geometry-distance) | 最近点、参数、双向查询、容差相交 |
| 圆弧与圆盘 | [有向圆弧](https://yszhao91.github.io/cga.js/zh/guide/playground.html#circle-arc) | 弧段范围、端点限制、迭代误差界 |
| 平面布尔 | [拓扑变化](https://yszhao91.github.io/cga.js/zh/guide/playground.html#polygon-topology) | 交/并/差/异或、多轮廓、孔洞、共边 |
| 偏移与描边 | [斜线端盖](https://yszhao91.github.io/cga.js/zh/guide/playground.html#offset-open-caps) | 尖/圆/方连接，平/圆/方端盖 |
| 三角剖分 | [多孔凹轮廓](https://yszhao91.github.io/cga.js/zh/guide/playground.html#triangulation-multiple-holes) | 3D 平面投影、原始顶点索引、多个孔洞 |
| Delaunay / Voronoi | [三角网](https://yszhao91.github.io/cga.js/zh/guide/playground.html#delaunay-delaunay) · [单元和邻居](https://yszhao91.github.io/cga.js/zh/guide/playground.html#voronoi) | 平面剖分、裁剪单元、站点与邻接 |
| 点云 | [三维凸包](https://yszhao91.github.io/cga.js/zh/guide/playground.html#hull-degeneracy) · [最近点对](https://yszhao91.github.io/cga.js/zh/guide/playground.html#closest-pair) | 共面/共线退化、三维 hull、最近点对 |
| 曲线与路径 | [Catmull–Rom](https://yszhao91.github.io/cga.js/zh/guide/playground.html#curve-catmull) · [里程采样](https://yszhao91.github.io/cga.js/zh/guide/playground.html#path-mileage) | 参数化、累计长度、切片与重采样 |
| 挤压与网格 | [带孔扫掠](https://yszhao91.github.io/cga.js/zh/guide/playground.html#extrude-holes-closed) | 平行移动标架、连接、封口、UV 与法线 |
| 平面切割 | [体积守恒](https://yszhao91.github.io/cga.js/zh/guide/playground.html#mesh-split-volume) | 分侧网格、属性插值、多轮廓封口 |
| 空间结构 | [KdTree](https://yszhao91.github.io/cga.js/zh/guide/playground.html#tree-kdtree) · [QuadTree](https://yszhao91.github.io/cga.js/zh/guide/playground.html#tree-quadtree) · [Frustum](https://yszhao91.github.io/cga.js/zh/guide/playground.html#frustum) | 最近邻、范围、空间划分、剔除与裁剪 |
| 高精度与 CSG | [精度投影](https://yszhao91.github.io/cga.js/zh/guide/playground.html#precision-projection) · [实体差集](https://yszhao91.github.io/cga.js/zh/guide/playground.html#csg-subtract) | Decimal 向量、平面、BSP 并/交/差 |
| IK | [自由 CCD](https://yszhao91.github.io/cga.js/zh/guide/playground.html#ik-free) · [铰链](https://yszhao91.github.io/cga.js/zh/guide/playground.html#ik-hinge) · [滑块](https://yszhao91.github.io/cga.js/zh/guide/playground.html#ik-slider) | 目标求解、累计限位、收敛与骨长 |
| GIS | [坐标转换](https://yszhao91.github.io/cga.js/zh/guide/playground.html#gis-coordinates) · [测地线](https://yszhao91.github.io/cga.js/zh/guide/playground.html#gis-geodesic) · [地形](https://yszhao91.github.io/cga.js/zh/guide/playground.html#gis-heightmap) | ECEF/WGS84、瓦片、影像、地形和任务 |
| 渲染与 GLSL | [查看器](https://yszhao91.github.io/cga.js/zh/guide/playground.html#glview) · [噪声](https://yszhao91.github.io/cga.js/zh/guide/playground.html#shader-classicnoise3d) | 可选 Three.js、材质、噪声和距离场 |

## 统一数据结构与接口

15 类几何体：`Point / Vec3`、`Line`、`Ray`、`Segment`、`Plane`、`Triangle`、`Rectangle`、`Circle`、`Disk`、`Sphere`、`Capsule`、`Box`、`Polyline`、`Polygon`、`Shape`。

- 查询共有 `kind`、`copy`、`clone`、`distancePoint`、`queryDistance` 和 `toJSON`；`geometryFromJSON` 校验并恢复数据。
- 距离结果必含 `distance / distanceSqr / closests / parameters`。最近点和参数始终按 `[a, b]` 排列；迭代圆类查询可报告 `errorBound`。
- 构造和克隆拥有独立坐标；查询保留输入。固定顶点对象支持索引与迭代，顶点数量固定。
- 网格统一使用 `IGeometry`：`position:number[]`，可选 `index / normal / uv / uv2 / tangent`。索引相对于该次返回的顶点数组。
- `Shape` 在外轮廓之外保留孔洞，并统一参与查询、剖分和序列化。

### 使用时需要明确的约定

| 项目 | 约定 |
| --- | --- |
| 直线 | `Line(origin, end)` 的第二项是另一个点 |
| 射线 | `Ray(origin, direction)` 的第二项是方向 |
| 线段 | 参数区间为 `[0, 1]` |
| 平面 | `normal · point + w = 0`；数值有符号距离单独定义 |
| 圆圈 / 圆盘 | `Circle` 表示圆周或有向圆弧；`Disk` 表示填充面 |
| 多边形 | 填充面；自交轮廓先整理，剖分孔洞须互不接触 |
| 单位 | 核心几何使用调用者的模型单位；GIS 经纬度内部为弧度，高度为米 |
| 资源所有权 | 查看器与效果显式释放；宿主模型的几何和材质由宿主管理 |

## 高精度、IK 与 GIS

```js
// example:domains
import { HVec3, IK, GIS, v3 } from '@xort/cga';

const precise = new HVec3('0.1', '0.2', '0.3').add(new HVec3('0.2', 0, 0));
console.log(precise.x.toString()); // 0.3：用字符串保留十进制输入

const skeleton = IK.Skeleton.fromPoints([v3(), v3(1,0,0), v3(2,0,0)]);
const solved = new IK.CCDSolver().solve(skeleton, v3(1,1,0));
console.log(solved.converged, solved.distance);

const ecef = GIS.GVec3.fromDegrees(116.4, 39.9, 50);
console.log(ecef.toCartographic()); // 经度/纬度为弧度，高度为米
```

CSG 使用凸多边形面组成的闭合定向实体。GIS 的 `Globe` 提供瓦片和网格数据层，宿主负责渲染；`pick` 查询参考椭球，`getHeight` 读取已加载地形。影像和地形服务通过 fetch / 解码器接入，演示中明确使用本地注入数据。详见[领域模块指南](docs/zh/guide/experimental.md)。

## 浏览器与可选 Three.js

核心计算无需 DOM、Three.js 或 GPU。按需安装渲染依赖：

```sh
npm install three
```

在 Vite 等支持包导入的浏览器工程中，先提供有高度的容器：

```html
<div id="view" style="height:420px;width:100%"></div>
```

```js
// example:browser
import { GLView, BreathLight } from '@xort/cga/three';

const view = new GLView({ container: document.querySelector('#view') });
const light = new BreathLight();
view.add(light);
view.addUpdates(time => light.update(time));
view.run();

// 在组件卸载或页面销毁时调用；自有模型资源也应按所有权释放。
const dispose = () => { light.dispose(); view.dispose(); };
window.addEventListener('pagehide', dispose, { once: true });
```

另有 `@xort/cga/shaders` 文本入口、`ThreeBSP` 和 `DiamondShader`。不使用打包器时可选择 `build/@xort_cga.js` 的全局 `cga`，或 `build/cga.esm.js` 的 ESM；这两个核心文件不包含 Three.js 查看器。

## 内部算法与依赖边界

几何、剖分、布尔、CSG、IK、GIS 测地线和高精度运算均在仓库内实现为 TypeScript，核心包 **零运行时依赖**。十进制采用内部 BigInt 内核；椭球测地线采用内部 Karney 移植，保留对跖点能力与 MIT 来源声明。开发工具不进入核心发行包，Three.js 是可选的显示适配器，GPU 着色器使用 GLSL。

```js
// example:decimal
import { Decimal, HVec3 } from '@xort/cga';
const previous = { precision: Decimal.precision, rounding: Decimal.rounding };
try {
  Decimal.set({ precision: 50, rounding: Decimal.ROUND_HALF_EVEN });
  console.log(new Decimal(2).sqrt().toString());
  console.log(new HVec3('0.1').add(new HVec3('0.2')).toJSON());
} finally { Decimal.set(previous); }
```

内部 Decimal 提供向量/CSG 所需算术、比较、开方和格式化；不宣称完整兼容 decimal.js 的三角函数、clone 或配置接口。构造时保留输入数字，运算按 1–1000 位有效数字舍入，默认 20 位；非有限值和超范围指数会报错。[实现、来源与迁移](docs/zh/guide/internal-algorithms.md)。

## 能力边界与剩余工作

- 浮点查询按容差计算，迭代预算耗尽会明确报错；距离为 0 的实体交叠查询不提供通用接触流形或穿透深度。
- 带孔剖分采用可见桥和耳切法，最坏 O(n³)。多边形布尔的边交点阶段 O(E²)，分类还需扫描原始边，适用于中小型轮廓。
- 平面布尔默认量化步长约为 `1e-6` 模型单位，可调整 `scale`；小于量化精度的特征可能合并。高精度向量不会自动把普通浮点布尔变为精确谓词算法。
- 圆角和圆端盖使用离散圆弧。对超大轮廓、极端长宽比和近重合边的性能与误差，还需要专门的基准与更强的数值谓词。
- 入口示例已覆盖，**方法级的独立演示仍需继续补充**，优先矩阵法线/投影、几何变换和缓冲属性；[方法清单](docs/zh/guide/method-coverage.md)明确区分独立示例和共享查询。
- 约束 Delaunay、BVH、大型数据增量更新、更多曲线/曲面、GIS 瓦片协议扩展属于后续能力，见[复审与路线图](docs/zh/guide/review-0.1.3.md)。

## 开发与验证

最低 Node.js **22.12**，建议使用 `.nvmrc` 指定的 **Node.js 26**。CI 同时验证 Linux / Windows 和 Node 22 / 24 / 26。

```sh
npm ci
npx playwright install chromium  # Windows 也可使用已安装的 Edge
npm run docs:dev                # 本地文档与演示
npm run verify                  # 完整验证
npm run algorithms:check        # 内部 TS、零运行时依赖、算法导入边界
npm run docs:screenshots        # 从真实浏览器重新生成 14 组、28 张截图
npm run media:check             # 截图哈希、尺寸、案例和源代码指纹
npm run api:check               # 方法级示例登记
npm run readme:check            # 执行 README 中的 Node.js 示例
npm run release:check -- --complete
```

源码目录与模块关系见[架构说明](docs/zh/guide/architecture.md)，截图参数和哈希保存在 `.release/screenshots.json`。新增公开入口须增加可操作案例；新功能与边界修复须提供相应的解析或独立参考验证。

每轮发布先规划版本并同步文档，再实现与验收，最后提交、推送、部署和发布 npm。版本末位每次加 1，满 100 进位：`0.1.99 → 0.2.0`、`0.99.99 → 1.0.0`。同一轮提交和授权重试保持相同版本。

[0.1.5 说明](docs/zh/guide/migration-0.1.5.md) · [缺口清单](docs/zh/guide/gaps.md) · [贡献约定](CONTRIBUTING.md) · [发布记录](docs/zh/release-status.md)

## 许可证

MIT License。第三方组件与着色器声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
