# 几何 API

## 数据约定

15 类几何体共享 `kind`、`copy`、`clone`、`distancePoint`、`queryDistance` 和 `toJSON`。`set`/`copy` 修改自身并返回自身；构造和克隆拥有独立坐标，查询保留输入。固定顶点对象支持索引与迭代，不支持改变顶点数量。

| 类型 | 构造与参数 |
| --- | --- |
| Point / Vec3 | `v3(x, y, z)` |
| Line | `new Line(origin, end)`；参数无界 |
| Ray | `new Ray(origin, direction)`；参数 ≥ 0 |
| Segment | `new Segment(p0, p1)`；参数 `[0, 1]` |
| Plane | `new Plane(normal, w)`；方程 `normal.dot(p) + w = 0` |
| Triangle | 三个顶点；重心参数之和为 1 |
| Rectangle | 四个沿边界排列、构成矩形的顶点 |
| Circle | `center, radius, startAngle?, lengthAngle?, normal?`；有向弧 |
| Disk | `center, radius, normal?`；填充圆面 |
| Sphere / Capsule / Box | 闭合实体；内部点距离为零 |
| Polyline / Polygon / Shape | 有序顶点；Shape 同时保留孔洞 |

零长度线性对象按点处理，退化三角形按边或点处理。法线须非零，半径须有限且非负。

## 距离与相交

```js
import { v3, Segment, distance, intersects } from '@xort/cga';
const a = v3(1, 2, 0), b = new Segment(v3(), v3(4, 0, 0));
const result = distance(a, b); // 也可 a.queryDistance(b)
console.log(result.distance, result.parameters); // 2, [0, 0.25]
console.log(intersects(a, b)); // false
```

结果必含 `distance`、`distanceSqr`、`closests` 和 `parameters`，按 `[a, b]` 排列。距离平方与两个最近点的实际距离一致。未使用的参数为 0，三角形使用重心数组。统一分派支持全部 225 种有序组合。

`intersects(a, b, tolerance = 1e-8)` 比较距离与容差。圆弧/圆盘支持 `tolerance`、`maximumIterations`；迭代结果含 `errorBound / iterations`，无法达到要求时抛错。

通过 `JSON.stringify(shape)` 序列化，`geometryFromJSON(data)` 校验并恢复。空包围盒使用 `empty: true`，避免非有限坐标。

## 平面与多边形

- `signedDistanceToPoint` 返回数字。`Line.intersectPlane`、`Ray.intersectPlane` 返回交点或 `undefined`，共面时返回起点。
- `Plane.intersectSegmentLw` 返回 `null`、单点或共面的两个端点；`Segment.intersectSegment` 返回 `intersected / colinear / points`。
- `splitSegment / splitTriangle / splitConvexPolygon` 返回 `positive / negative / common / orientation`，切点同时属于两侧。
- `clipPolygons(subject, clip, operation, normal?, scale=1e6)` 返回全部轮廓；运算为 `intersection / union / difference / xor`，共面轮廓按偶奇填充。
- `offsetPaths(rings, delta, normal?, join?, end?, miterLimit=2, scale=1e6)` 返回全部偏移轮廓。闭合轮廓正值向外；单轮廓便捷方法遇到多结果会抛错。
- `triangulation(boundary, holes?, { feature?, normal? })` 返回外边界后接各孔洞顶点的索引；`feature` 支持 `xy / xz / yz / xyz`，xyz 将各环投影到共同平面。

## 点集与空间查询

`convexHull` 处理共面点；`convexHull3D` 返回仿射 `dimension`、独立顶点与朝外面。`closestPair` 返回精确最近点对及原始索引。`Delaunator` 剖分 XY 坐标；`Delaunay` 增加 `find / neighbors / voronoi`。Voronoi 单元为裁剪后的闭环或 `null`。

KdTree、QuadTree 和有序树分别提供最近邻/范围或有序查询。BSP 用于候选筛选；Frustum 提供剔除和裁剪。[演示](./playground.md)包含各入口，[路径与网格](./meshes.md)另有说明。

## 边界 {#limits}

- 普通几何使用 JavaScript 浮点和容差；旧分类仍有 `delta4 = 1e-4`，应选择合适的模型尺度。
- 实体交叠时距离为零，不提供通用穿透深度或接触流形。
- 平面布尔默认量化约 `1e-6` 模型单位，`scale` 可调；更小特征可能合并，超出安全坐标范围会被拒绝。
- 剖分要求简单、互不接触的环，自交应先清理。可见桥耳切最坏 O(n³)，布尔交点阶段 O(E²)，分类还需额外扫描。
- 空或非法几何可能抛出 `RangeError`，凸包退化会明确报告。[高精度数值](./internal-algorithms.md)不会自动把普通查询变成精确谓词算法。
