# 0.1.0 接口迁移

> 此页记录 0.1.0 的历史迁移；当前升级请同时阅读 [0.1.1 迁移](./migration-0.1.1.md)。

包采用原生 ESM/CJS 条件导出，最低 Node.js 22.12；CommonJS 的 require 使用 dist/index.cjs。旧的内部 dist 路径不属于稳定公共入口。开发命令 npm run dev 改用 Vite，文档改用 VitePress/Vue 3。

`0.1.0` 统一了几何结构和查询结果，包含以下行为调整。升级前请核对受影响的调用。

| 旧行为                                                | 新行为 / 迁移方式                                                                                                      |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 文档使用 `@xort/cga`                                  | 正确包名为 `@xort/cga`                                                                                                 |
| `Plane.distancePoint(p)` 返回数字                     | 返回完整 `DistanceResult`；数字有符号距离改用 `signedDistanceToPoint(p)`                                               |
| 点到平面部分 API 使用 `n·p - w`                       | 所有 `Plane` 统一为 `n·p + w = 0`；旧的正偏移量需取负号                                                                |
| `Plane.origin` 可能与方程不同步                       | 改为从当前法线和 w 推导的只读点                                                                                        |
| 线/射线到线段使用中心化长度参数                       | 线段参数全部为 `[0, 1]`，可直接 `p0.clone().lerp(p1, t)`                                                               |
| 点到胶囊体可能返回负距离，最近点缺少中心平移          | 距离非负，内部返回 0；负间隙放在 `signedDistance`，最近点位于实际世界坐标                                              |
| 距离结果字段可缺失、最近点顺序不一致                  | 距离、平方、最近点和参数必填，按调用者/参数对象排列                                                                    |
| `Ray` 构造会修改传入方向                              | 构造器复制坐标与方向；后续修改原对象不影响几何体                                                                       |
| `distancePloyline` 拼写错误                           | 使用 `distancePolyline`；保留旧别名                                                                                    |
| `Polygon.containPoint` 是空方法                       | 使用 `containsPoint`，旧名作为可用别名保留                                                                             |
| `Polygon.offset / Polyline.offset` 返回空或不完整结果 | 使用 Clipper；多轮廓时改用 `offsetPaths` 获取全部结果                                                                  |
| 树方法直接抛 `Method not implemented`                 | 共用 `add => this / remove => boolean / find => array`；BTree / KdTree / QuadTree 已提供专用索引，其余类型保留容器行为 |

`Line` 的构造仍是两点，`Ray` 仍是起点和方向，`Segment / Triangle / Rectangle` 保留索引和迭代访问，但不再继承 Array；Array.isArray 返回 false，push/splice 不再提供。派生几何属性实时推导。

旧的 `projectOnPlaneNormalDis(normal, w)` 保留显式的 `n·p = w` 含义；`projectOnPlaneNormal(normal, w)` 与 `Plane` 一致，使用 `n·p + w = 0`。新代码优先使用 `projectOnPlane(plane)` 避免混淆。

`Circle` 虽然包含弧度字段，距离查询针对完整圆周。若需要圆弧最近点，不能直接将完整圆圈结果当作圆弧结果。
