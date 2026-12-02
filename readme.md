# cga.js

JavaScript / TypeScript 计算几何库：统一几何查询、最近点与参数、平面和实体布尔、剖分、点云、路径、网格、GIS 和逆运动学。核心计算可在 Node.js 和浏览器运行，不要求 DOM、Three.js 或 WebGL。

[文档](https://yszhao91.github.io/cga.js/) · [API](docs/guide/api.md) · [模块指南](docs/guide/experimental.md) · [0.1.2 迁移](docs/guide/migration-0.1.2.md) · [缺口验收](docs/guide/gaps.md) · [贡献](CONTRIBUTING.md)

<!-- release-status:start -->
本轮发行版本为 **0.1.2**：升级工具链，移除 Earcut / 旧 Clipper，使用自有 TypeScript 内核，并修复线上文档部署。npm latest 与线上部署的实际回执以版本状态页为准。进度见[缺口清单](docs/guide/gaps.md)与[版本状态](docs/release-status.md)。
<!-- release-status:end -->

## 可操作算法示例

[进入示例库](https://yszhao91.github.io/cga.js/guide/playground.html) · [完整覆盖清单](docs/guide/demo-coverage.md) · [自有内核说明](docs/guide/polygon-kernels.md) · [升级记录](docs/guide/upgrades-0.1.2.md)

88 个案例覆盖几何查询、平面布尔、带孔剖分、点云、曲线、网格、空间树、高精度 CSG、IK、GIS 和 GLSL。展示代码与实际执行代码相同；参数修改、画面像素变化和全部 225 个几何组合均纳入浏览器回归。覆盖统计按公开入口和算法族计数，类型、常量及全部重载不单独计数。

## 安装与使用

```sh
npm install @xort/cga
```

```ts
import { v3, Segment, Circle, distance, intersects } from '@xort/cga';

const point = v3(1, 2, 0);
const segment = new Segment(v3(), v3(4, 0, 0));
const result = distance(point, segment);
console.log(result.distance);       // 2
console.log(result.closests);       // [(1,2,0), (1,0,0)]
console.log(result.parameters);     // [0, 0.25]
point.queryDistance(segment);      // 各几何体共有的方法，与 distance 返回相同结构

const arc = new Circle(v3(), 1, 0, Math.PI / 2, v3(0, 0, 1));
console.log(distance(arc, v3(-1, 0, 0)).distance); // √2，受圆弧范围限制
console.log(intersects(segment, arc));           // true
```

CommonJS 使用 `const { v3, distance } = require('@xort/cga')`。浏览器直接引入 `build/@xort_cga.js` 后使用全局 `cga`；原生 ESM 文件为 `build/cga.esm.js`。

## 统一数据接口

`Point / Vec3`、直线、射线、线段、平面、三角形、矩形、圆弧、圆盘、球体、胶囊体、包围盒、折线、多边形和带孔 `Shape` 共享：

- `kind`、`copy(source)`、`clone()`、`distancePoint(point)`、`queryDistance(other, options?)`、`toJSON()`。
- `distance / distanceSqr / closests / parameters` 是必填字段；最近点和参数始终按操作数 `[a, b]` 排列。
- 构造器与克隆拥有坐标；查询不修改输入。固定顶点几何体支持索引和迭代，顶点数量不可被数组操作改变。
- `geometryFromJSON` 校验并恢复统一数据；`Shape` 的孔洞一起序列化。

`Vec3.distanceTo` 继续返回点间数值距离；几何查询统一使用 `queryDistance`。`Line(origin, end)` 第二项是另一个点，`Ray(origin, direction)` 第二项是方向。线段参数为 `[0,1]`；平面方程为 `n·p + w = 0`。

## 算法覆盖

上述几何体支持全部两两距离与容差相交判断。球体、胶囊体、包围盒按闭合实体处理；圆圈是圆周/圆弧，圆盘和多边形是填充面。自交多边形应先整理为简单轮廓。

| 范围 | 入口与行为 |
| --- | --- |
| 距离与最近点 | `distance / queryDistance / intersects`；线性、退化、平行、共面、圆弧和圆盘组合 |
| 曲线求解 | 线性对象到圆弧的四次多项式候选；弧段自适应界；圆盘凸距离 GJK；迭代结果附 `errorBound` |
| 切割网格 | `Plane.splitGeometry(..., { cap: true })`、`splitPlaneGeometry`；属性插值、多轮廓与孔洞封口 |
| 平面多边形 | 包含、清理、偏移、交/并/差/异或；自有 TypeScript 内核，局部量化精度可配置 |
| 剖分与点云 | 自有带孔耳切剖分、Delaunay/Voronoi、共面凸包、`convexHull3D`、三维最近点对 `O(n log n)` |
| 路径与挤压 | 路径里程/采样/变换刷新、Catmull–Rom、平行移动标架、转角、端盖、孔洞、UV 与法线 |
| 空间结构 | BTree、KdTree、QuadTree、BSP 平面划分、PolyTree 外轮廓/孔洞/岛屿层次 |
| 高精度与实体布尔 | `HVec3`、`Robust.Vec / Plane`、`CSG.BSP` 的并/交/差 |
| 逆运动学 | `IK` 骨链、关节、CCD、铰链角度及滑块位移约束 |
| GIS | `GIS` ECEF/WGS84、椭球正反算、Karney 测地线、瓦片、影像/地形、任务和 Globe 数据层 |
| 渲染适配与着色器 | 可选 `@xort/cga/three` 和 `@xort/cga/shaders`；独立于主包渲染环境 |

圆类迭代查询可传 `{ tolerance, maximumIterations }`。达到迭代预算仍无法满足误差要求时抛错；普通数值几何使用浮点运算，不能把容差判断当作精确算术谓词。高精度向量使用 Decimal，字符串输入可保留 JS number 无法表达的有效位数。

## 领域模块

```ts
import { HVec3, IK, GIS, v3 } from '@xort/cga';

console.log(new HVec3('0.1', '0.2', '0.3').add(new HVec3('0.2', 0, 0)).x.toString()); // 0.3

const chain = IK.Skeleton.fromPoints([v3(), v3(1,0,0), v3(2,0,0)]);
const solved = new IK.CCDSolver().solve(chain, v3(1,1,0));
console.log(solved.converged, solved.distance);

const coordinate = GIS.GVec3.fromDegrees(116.4, 39.9, 50);
console.log(coordinate.toCartographic()); // 弧度、米；ECEF 的 Z 轴朝北
```

```sh
npm install three
```

```ts
import { GLView, BreathLight, ThreeBSP } from '@xort/cga/three';
import { shaders } from '@xort/cga/shaders';
const view = new GLView({ container: document.querySelector('#view')! });
const light = new BreathLight();
view.add(light);
view.addUpdates(time => light.update(time));
view.run();
// 页面卸载时 view.dispose(); light.dispose();
```

GIS 影像与地形可通过 fetch/解码器适配真实服务。Globe 管理几何和瓦片数据，由宿主渲染器消费网格；`pick` 针对参考椭球，`getHeight` 读取已加载地形。详见[模块指南](docs/guide/experimental.md)和[网格指南](docs/guide/meshes.md)。

## 开发与发布

最低 Node.js 22.12，建议 Node.js 24。先 `npm ci`，浏览器测试环境执行 `npx playwright install chromium`（Windows 也可使用已安装的 Edge）。

```sh
npm run verify          # 版本、全仓源文件、类型、格式、测试、文档、示例、浏览器、依赖及打包
npm run release:check -- --complete
```

每轮发布先规划版本、更新包和相关文档，然后实现、验收，最后提交、推送和发布。末位每次加 1，满 100 向前进位：`0.1.99 → 0.2.0`、`0.99.99 → 1.0.0`。同一轮的修复和授权重试不重复升版。

缺口清单全部验收、计划状态为 `ready` 后，提交脚本和发布钩子才放行。[版本规则](docs/guide/releasing.md) · [架构](docs/guide/architecture.md) · [审核记录](docs/guide/audit.md)

MIT License；第三方组件和着色器声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
