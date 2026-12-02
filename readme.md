# cga.js

JavaScript / TypeScript 计算几何库，面向 Web 图形、三维编辑器和几何数据处理。自带向量、矩阵与四元数；核心计算不依赖 Three.js、DOM 或 WebGL。

Computational geometry for JavaScript and TypeScript: distances with closest points, intersections, clipping, triangulation and point clouds.

[文档与示例](https://yszhao91.github.io/cga.js/) · [算法与接口说明](docs/guide/api.md) · [迁移说明](docs/guide/migration.md) · [审核记录](docs/guide/audit.md) · [Issues](https://github.com/yszhao91/cga.js/issues)

## 安装

```sh
npm install @xort/cga
```

包名是 **`@xort/cga`**。本指南对应 `0.1.0`；从旧版升级前请阅读[迁移说明](docs/guide/migration.md)。

## 快速开始

```ts
import { v3, Segment, Plane, distance, intersects } from '@xort/cga';

const point = v3(1, 2, 0);
const segment = new Segment(v3(0, 0, 0), v3(4, 0, 0));
const result = distance(point, segment);

console.log(result.distance); // 2
console.log(result.distanceSqr); // 4
console.log(result.closests[0]); // (1, 2, 0)，属于 point
console.log(result.closests[1]); // (1, 0, 0)，属于 segment
console.log(result.parameters); // [0, 0.25]

// 直接调用几何体方法也返回相同的距离结果结构
point.distanceSegment(segment);
segment.distancePoint(point);

// 平面方程：normal.dot(p) + w = 0，此处为 y = 1
const plane = new Plane(v3(0, 1, 0), -1);
console.log(intersects(segment, plane)); // false
console.log(plane.signedDistanceToPoint(point)); // 1
```

CommonJS：

```js
const { v3, Segment, distance } = require('@xort/cga');
console.log(distance(v3(1, 2, 0), new Segment(v3(), v3(4, 0, 0))).distance);
```

浏览器直接引用：构建后复制 `build/@xort_cga.js`，通过全局对象 `cga` 使用。

```html
<script src="./build/@xort_cga.js"></script>
<script>
    const result = cga.distance(cga.v3(1, 2, 0), new cga.Segment(cga.v3(), cga.v3(4, 0, 0)));
    console.log(result.distance); // 2
</script>
```

## 统一接口与约定

基础几何体实现 `GeometryQuery<T>`：稳定的 `kind` 标识、`copy(source)`、`clone()`、`distancePoint(point)` 和 `toJSON()`。各类 `set(...)` 和 `copy(...)` 修改自身并返回自身；构造器和 `clone()` 拥有独立坐标。线段、三角形、矩形采用固定顶点集合，不继承 Array，保留索引、迭代与 map 访问。`Point` / `Vec3` 可直接作为点使用。

所有距离查询返回完整的 `DistanceResult`：

```ts
interface DistanceResult {
    distance: number; // 非负
    distanceSqr: number; // distance 的平方
    closests: Vec3[]; // [调用者上的点, 参数对象上的点]
    parameters: Array<number | number[]>; // 与最近点同序
    signedDistance?: number;
    interior?: boolean;
    // 另有 triangleParameters、rectangleParameters、segmentIndex 等补充字段
}
```

- `Line(origin, end)` 的第二个参数是另一个点；`Ray(origin, direction)` 的第二个参数是方向。
- 直线参数无界，射线参数非负，线段参数统一为 `[0, 1]`。三角形使用重心坐标。
- `Plane` 统一使用 `n·p + w = 0`，允许非单位法线；数字形式的有符号距离使用 `signedDistanceToPoint`。
- 球体、胶囊体和包围盒按闭合实体计算。内部或重叠距离为 `0`；球体与胶囊体的轴线间隙保存在 `signedDistance`。
- 圆圈是整条圆周，圆盘是填充圆面。`Circle` 的距离查询目前针对完整圆周，不按弧度字段裁剪。
- 距离查询不修改输入。线段和矩形的派生属性随顶点实时推导，不保留容易失效的缓存。

接口变化与旧调用迁移见[迁移说明](docs/guide/migration.md)。

## 算法覆盖

下面的核心集合支持任意两者之间的 `distance(a, b)` 和 `intersects(a, b)`，包含正反查询：

**点、直线、射线、线段、平面、三角形、矩形、球体、胶囊体、轴对齐包围盒。**

| 类别               | 入口                                                                      | 范围                                                     |
| ------------------ | ------------------------------------------------------------------------- | -------------------------------------------------------- |
| 最近距离与最近点   | `distance(a, b)` / `a.distanceX(b)`                                       | 核心集合全部组合；零长度线段、退化三角形、平行和共面情形 |
| 圆圈、圆盘距离     | `point.distanceCircle / distanceDisk`                                     | 任意平面上的点到完整圆圈、圆盘                           |
| 求交               | `intersects`、`intersectPlane`、`intersectSegment`                        | 容差判断、直线/射线与平面、线段交点与共线重叠端点        |
| 平面切割           | `splitSegment / splitTriangle / splitConvexPolygon / Plane.splitGeometry` | 有序顶点；网格属性插值；切口不封盖                       |
| 多边形包含         | `Polygon.containsPoint`                                                   | 共面简单多边形，边界包含在内                             |
| 多边形布尔         | `clipPolygons`                                                            | 交、并、差、异或；支持共面轮廓与孔洞，偶奇填充           |
| 清理与偏移         | `cleanPolygon / simplifyPolygon / offsetPaths`                            | Clipper，整数缩放；支持多轮廓输出                        |
| 三角剖分           | `triangulation`                                                           | Earcut，支持孔洞、XY/XZ/YZ 和法线投影                    |
| Delaunay / Voronoi | `Delaunator`、`Delaunay`、`delaunay.voronoi`                              | 二维平面点集，裁剪单元多边形                             |
| 凸包               | `convexHull`、`ConvexHull`                                                | 共面三维点集，单调链 `O(n log n)`                        |
| 最近点对           | `closestPair`                                                             | 精确三维距离，扫描剪枝，最坏 `O(n²)`                     |
| 点集操作           | `projectOnPlane / reverseOnPlane / simplifyPointList`                     | 投影、镜像、折线简化                                     |
| 网格与数学         | `extrude` 相关函数、`calculateVolume`、`Vec* / Mat* / Quat`               | 挤出、闭合定向三角网格体积、基础数学                     |

圆圈/圆盘与其他面体之间的全部距离组合尚未提供；不支持的统一查询会抛出 `RangeError`。BTree 提供比较器索引，KdTree 提供三维最近邻/范围查询，QuadTree 提供二维空间查询；BSP/PolyTree 保留为通用容器。源码中的 GIS、IK、高精度 CSG 草稿不属于已验证的核心算法，详见[审核记录](docs/guide/audit.md)。

## 更多示例

```ts
import { v3, convexHull, closestPair, triangulation, Delaunay, clipPolygons } from '@xort/cga';

const boundary = [v3(), v3(4, 0, 0), v3(4, 4, 0), v3(0, 4, 0)];
const hole = [v3(1, 1, 0), v3(1, 2, 0), v3(2, 2, 0), v3(2, 1, 0)];
const indices = triangulation(boundary, [hole], { normal: v3(0, 0, 1) });
// 索引对应 [...boundary, ...hole]，原始坐标不会被修改

const hull = convexHull([...boundary, v3(2, 2, 0)], v3(0, 0, 1));
const pair = closestPair(boundary); // parameters 是原始点数组中的两个索引
const contours = clipPolygons([boundary], [hole], 'difference');

// 输入是扁平的 [x0, y0, x1, y1, ...]
const delaunay = Delaunay.from([0, 0, 4, 0, 4, 4, 0, 4, 2, 2]);
const cells = [...delaunay.voronoi([-1, -1, 5, 5]).cellPolygons()];
```

## 开发与验证

最低 Node.js 22.12，建议 Node.js 24。依赖通过 `package-lock.json` 锁定。

```sh
npm ci
npm run typecheck
npm test
npm run test:coverage
npm run docs:build
npm pack --dry-run
```

`npm run build` 生成：

| 路径                                   | 用途                                       |
| -------------------------------------- | ------------------------------------------ |
| `dist/index.js` / `dist/index.cjs`     | 原生 ESM / CommonJS，通过 exports 自动选择 |
| `build/@xort_cga.js`                   | UMD，浏览器全局 `cga`                      |
| `build/cga.esm.js`                     | ES module，供打包工具使用                  |
| `dist/index.d.ts` / `dist/index.d.cts` | ESM / CJS 对应类型声明                     |
| `build/cga.d.ts`                       | 汇总声明                                   |

CI 在 Linux / Windows、Node.js 22 / 24 上执行类型检查、测试与包检查。测试包含已知解、参数重建、输入不变性、双向查询、退化案例和固定种子的随机对照。

工具链已升级为 Vite 8、TypeScript 6、Vue 3 和固定版本的 VitePress 2 alpha；旧 Webpack/VuePress 构建已移除。架构、依赖选择及研究模块边界见[架构说明](docs/guide/architecture.md)。

## 贡献与许可

欢迎通过 [Issues](https://github.com/yszhao91/cga.js/issues) 提交算法需求和最小复现，或提交附带边界测试的 PR。新增算法请同步更新覆盖说明，并保持距离结果和最近点顺序一致。

本项目采用 [MIT License](LICENSE)。集成的 Clipper 采用 Boost Software License，见 [第三方声明](THIRD_PARTY_NOTICES.md)。算法设计受到 Wild Magic / Geometric Tools 的启发。

[计算几何专栏](https://zhuanlan.zhihu.com/c_1196384168014368768) · QQ 交流群：284389784 · [作者主页](https://github.com/yszhao91)
