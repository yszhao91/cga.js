# 几何查询 API（0.1.2）

## 基础结构

`Point` / `Vec3`、`Line`、`Ray`、`Segment`、`Plane`、`Triangle`、`Rectangle`、`Circle`、`Disk`、`Sphere`、`Capsule`、`Box` 实现 `GeometryQuery<T>`：

```ts
interface GeometryQuery<T> {
    readonly kind: GeometryKind;
    copy(source: T): this;
    clone(): T;
    distancePoint(point: Vec3): DistanceResult;
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    toJSON(): GeometryData;
}
```

`set(...)`、`copy(...)` 返回调用者，`clone()` 深拷贝坐标。点使用 `v3(x, y, z)` 或 `new Point(x, y, z)`。线段、三角形、矩形保留数组访问，并使用固定顶点集合代替 Array 继承，`map / slice` 返回普通数组，不支持 push/splice。

| 类型      | 构造参数                                             | 参数约定                            |
| --------- | ---------------------------------------------------- | ----------------------------------- |
| Line      | `origin, end`                                        | `origin + direction * t`，无界      |
| Ray       | `origin, direction`                                  | `origin + direction * t`，`t >= 0`  |
| Segment   | `p0, p1`                                             | `p0 + (p1 - p0) * t`，`0 <= t <= 1` |
| Plane     | `normal, w`                                          | `normal.dot(p) + w = 0`             |
| Triangle  | `p0, p1, p2`                                         | 三个重心权重，和为 1                |
| Rectangle | 四个按边界顺序排列的顶点                             | 两个中心局部轴坐标；输入须为矩形    |
| Circle    | `center, radius, startAngle?, lengthAngle?, normal?` | 按起角及有向弧长限定距离                    |
| Disk      | `center, radius, normal?`                            | 填充圆面                            |
| Sphere    | `center, radius`                                     | 闭合球体                            |
| Capsule   | `p0, p1, radius`                                     | 线段扫掠球体                        |
| Box       | `min, max`                                           | 轴对齐闭合包围盒；默认构造为空      |

零长度直线、射线和线段作为点处理。退化三角形按边或点处理。平面和圆类要求非零法线，半径须有限且非负。

## 距离与相交

```ts
import { v3, Segment, distance, intersects } from '@xort/cga';
const a = v3(1, 2, 0);
const b = new Segment(v3(), v3(4, 0, 0));
const result = distance(a, b);
// 与 a.distanceSegment(b) 一致
```

`distance(a, b, options?)` 和 `a.queryDistance(b, options?)` 对点、直线、射线、线段、平面、三角形、矩形、圆弧、圆盘、球体、胶囊体、包围盒、折线、多边形及带孔 Shape 的所有两两组合提供对称分派。某些直接方法只在一个操作数上定义；统一入口自动选择并交换最近点顺序。不支持的组合抛出 `RangeError`。

`distance`、`distanceSqr`、`closests`、`parameters` 均为必填。最近点与参数按 `[a, b]` 顺序排列，满足：

```text
distance >= 0
distanceSqr = distance * distance
distanceSqr = closests[0].distanceToSquared(closests[1])
```

未使用的参数为 `0`；线性对象使用上表参数；三角形使用重心数组；圆体保留中心或轴线求解参数。组合查询的辅助字段仅对对应子查询有意义，不作为通用序列化协议。

`JSON.stringify(shape)` 使用统一的 `{ kind, vertices, ... }` 数据格式；`geometryFromJSON(data)` 校验坐标、顶点数量和形状参数，恢复带独立坐标的几何对象。空包围盒以 `empty: true` 表达，不将 Infinity 转成 null。

`intersects(a, b, tolerance = 1e-8)` 判断距离是否不大于容差。球体、胶囊体、包围盒的内部距离为 0。圆体的 `signedDistance` 是中心/轴线间距减半径，不保证是任意两个重叠实体的最小平移穿透深度。

圆弧和圆盘查询接入全部组合。圆弧使用多项式候选或自适应弧/弦界，圆盘使用凸距离或解析查询。options 可设置 tolerance 和 maximumIterations，迭代结果附 errorBound / iterations，无法达到误差要求时抛错。误差界针对数值求解，计算本身仍使用浮点数。

## 平面与切割

```ts
import { v3, Plane, Line } from '@xort/cga';
const plane = Plane.setFromPointNormal(v3(0, 0, 2), v3(0, 0, 2));
const line = new Line(v3(), v3(0, 0, 1));
const hit = line.intersectPlane(plane); // (0, 0, 2)，不限制在线段内
const signed = plane.signedDistanceToPoint(v3(0, 0, 5)); // 3
```

`Line.intersectPlane / Ray.intersectPlane` 无交点返回 `undefined`，共面时返回起点。`Plane.intersectSegmentLw` 无交点返回 `null`，单点相交返回 `Vec3`，整段共面返回两个端点。`Segment.intersectSegment` 返回 `intersected / colinear / points`，重叠时 `points` 包含重叠两端。

`splitSegment / splitTriangle / splitConvexPolygon` 返回 `{ positive, negative, common, orientation }`。正负部分是沿原边界排列的顶点，切割点同时属于两侧。`common` 是交点集或共面轮廓。`Orientation.Common` 和 `Orientation.Intersect` 保留旧枚举数值 3；需结合具体点集区分。

`Plane.splitGeometry(plane, geometry)` 返回 `{ positive, negative, common }` 三份三角网格，支持有/无索引输入，并插值 `normal / uv / uv2 / tangent`。插值法线需要时可再归一化。默认不封盖；第三个参数 `{ cap:true, tolerance:1e-8 }` 对闭合流形切口生成朝外的封口，支持多环和孔洞，开放切口报错。`splitPlaneGeometry` 提供 BufferGeometry 入口。

## 多边形运算

`Polygon.containsPoint`（兼容别名 `containPoint`）包含边界点，排除离开平面的点；点距离针对整个填充多边形。自交轮廓先用 `simplifyPolygon` 整理。

`clipPolygons(subject, clip, operation, normal?, scale = 1e6)` 返回 `Vec3[][]`。`operation` 为 `intersection / union / difference / xor`，按偶奇规则处理孔洞，所有轮廓需共面。

`offsetPaths(rings, delta, normal?, join = JoinType.Miter, end = EndType.etClosedPolygon, miterLimit = 2, scale = 1e6)` 返回全部偏移轮廓。闭合多边形正偏移向外，负偏移向内；开放折线偏移返回描边轮廓。`Polygon.offset` / `Polyline.offset` 仅接受单轮廓结果，出现多轮廓时抛错，避免丢失几何。

自有 TypeScript 内核使用局部量化坐标，默认量化步长约为 `1e-6`；投影坐标相对首点缩放，超过安全范围会拒绝。需要更高精度时显式调整 `scale`，并注意坐标范围。

## 点集、剖分与图

- `convexHull(points, normal?)`：共面点集凸包，返回不重复首点的逆时针顶点；不修改原数组。`ConvexHull(...).hull` 为类形式。
- `convexHull3D(points, tolerance=1e-10)`：增量三维凸包，返回 dimension、独立 vertices 和朝外 faces；退化输入报告仿射维度。tolerance 相对于点集跨度，最坏 O(n²)。
- `closestPair(points)`：三维精确最近点对，至少两个点；`parameters` 返回原始索引，分治与条带网格复杂度 `O(n log n)`。
- `triangulation(boundary, holes?, { feature?, normal? })`：返回扁平三角形索引，对应外轮廓后依次连接的孔洞顶点。`feature` 支持 `xy / xz / yz / xyz`；`xyz` 将所有轮廓投影到共同平面。`dim` 保留兼容字段，剖分内部始终使用二维投影。
- `Delaunator.from([x0, y0, ...]) / fromVecs(points)`：二维 Delaunay 三角网。
- `Delaunay.from(...)`：提供 `find / neighbors / voronoi`；空集合 `find` 返回 `-1`。共线输入可能经过微扰以构造拓扑。
- `voronoi.cellPolygon(i)`：闭合的 `number[][]`，无单元返回 `null`；`cellPolygons()` 遍历有效单元。
- `recognitionPlane` 要求至少三个不共线点；`isInOnePlane` 返回平面或 `false`，退化输入抛错。

## 数值与边界

主几何查询使用 JavaScript 浮点数；HVec3 / Robust / CSG 使用内部 BigInt Decimal，可从主入口导入 `Decimal` 与 `DecimalValue`；用 `Decimal.set` 配置有效位与舍入。[支持范围与迁移](./internal-algorithms.md)。几何尺度差异很大时，先平移或缩放输入。求交与分类使用容差，不是精确算术谓词；`delta4 = 1e-4` 仍用于旧平面分类 API。

空折线、空包围盒、不合法平面或不足以定义唯一平面的点集会抛出 `RangeError`。点集凸包的空、单点和共线输入分别返回空数组、单点和两个极端点。

## 领域与网格接口

高精度、实体布尔、IK、GIS 的 API 和输入范围见[模块指南](./experimental.md)；路径、Shape、挤压、网格、Three.js 和着色器见[网格指南](./meshes.md)。版本和验收见[发布指南](./releasing.md)与[缺口清单](./gaps.md)。

全部可操作案例见[算法交互示例](./playground.md)和[公开入口覆盖表](./demo-coverage.md)。本轮内核范围与复杂度见[自有多边形内核](./polygon-kernels.md)。
