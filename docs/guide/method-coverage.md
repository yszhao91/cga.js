# 方法级示例登记（0.1.3）

公开入口映射和方法级演示是两个维度。本表从 TypeScript 声明提取 **92 个类的 897 个自身公有方法**，不重复继承方法、构造器或访问器。明确标注独立示例 72 项，共享几何查询案例覆盖 110 项，其余 715 项尚未单独登记示例。

登记来自示例的 API 标签，不是运行时调用追踪；共享查询表示同类问题由统一入口演示，不保证每个便捷方法都被直接调用。

**未单独登记不等于未实现或未测试**，其中包含数据转换、copy/set、缓存和资源生命周期方法；该数字不应当作“缺失算法数”。标注独立示例也不能替代数值正确性测试。完整条目见[机器清单](https://github.com/yszhao91/cga.js/blob/master/.release/api-methods.json)。

| 类 | 自身方法 | 独立示例标注 | 共享距离查询 | 尚未单独登记 |
| --- | ---: | ---: | ---: | ---: |
| `ArrayObject` | 5 | 0 | 0 | 5 |
| `BSP` | 6 | 3 | 0 | 3 |
| `BTree` | 3 | 0 | 0 | 3 |
| `Box` | 24 | 0 | 11 | 13 |
| `BreathLight` | 2 | 0 | 0 | 2 |
| `BufferAttribute` | 27 | 0 | 0 | 27 |
| `BufferGeometry` | 32 | 0 | 0 | 32 |
| `CSG.BSP` | 7 | 0 | 0 | 7 |
| `CSG.Node` | 6 | 0 | 0 | 6 |
| `CSG.Polygon` | 6 | 0 | 0 | 6 |
| `Capsule` | 15 | 0 | 10 | 5 |
| `Circle` | 18 | 8 | 2 | 8 |
| `Color` | 13 | 0 | 0 | 13 |
| `ConvexHull` | 0 | 0 | 0 | 0 |
| `Curve` | 3 | 3 | 0 | 0 |
| `Decimal` | 33 | 4 | 0 | 29 |
| `Delaunator` | 3 | 2 | 0 | 1 |
| `Delaunay` | 5 | 4 | 0 | 1 |
| `DelaunaySlow` | 5 | 1 | 0 | 4 |
| `Disk` | 8 | 0 | 2 | 6 |
| `Distance` | 3 | 3 | 0 | 0 |
| `Euler` | 11 | 0 | 0 | 11 |
| `EventHandler` | 5 | 0 | 0 | 5 |
| `Extrude` | 2 | 1 | 0 | 1 |
| `Float32BufferAttribute` | 0 | 0 | 0 | 0 |
| `Float64BufferAttribute` | 0 | 0 | 0 | 0 |
| `Frustum` | 11 | 6 | 0 | 5 |
| `GIS.Cartographic` | 5 | 0 | 0 | 5 |
| `GIS.DcImageryProvider` | 1 | 0 | 0 | 1 |
| `GIS.DcTerrainProvider` | 2 | 0 | 0 | 2 |
| `GIS.Ellipsoid` | 4 | 0 | 0 | 4 |
| `GIS.EllipsoidGeodesic` | 4 | 0 | 0 | 4 |
| `GIS.EllipsoidTerrainProvider` | 1 | 0 | 0 | 1 |
| `GIS.GVec3` | 4 | 0 | 0 | 4 |
| `GIS.GeographicTilingScheme` | 4 | 0 | 0 | 4 |
| `GIS.Globe` | 4 | 0 | 0 | 4 |
| `GIS.GlobeSurfaceShaderSet` | 3 | 0 | 0 | 3 |
| `GIS.GlobeSurfaceTileProvider` | 4 | 0 | 0 | 4 |
| `GIS.HeightmapTerrainData` | 2 | 0 | 0 | 2 |
| `GIS.ImageryLayer` | 1 | 0 | 0 | 1 |
| `GIS.ImageryLayerCollection` | 11 | 0 | 0 | 11 |
| `GIS.ImageryProvider` | 2 | 0 | 0 | 2 |
| `GIS.QuadtreePrimitive` | 4 | 0 | 0 | 4 |
| `GIS.QuadtreeTile` | 1 | 0 | 0 | 1 |
| `GIS.Rectangle` | 7 | 0 | 0 | 7 |
| `GIS.TaskProcessor` | 3 | 0 | 0 | 3 |
| `GIS.TerrainProvider` | 2 | 0 | 0 | 2 |
| `GIS.UrlTemplateImageryProvider` | 2 | 0 | 0 | 2 |
| `GLView` | 32 | 0 | 0 | 32 |
| `IK.Bone` | 1 | 0 | 0 | 1 |
| `IK.CCDSolver` | 7 | 0 | 0 | 7 |
| `IK.HingeConstraint` | 1 | 0 | 0 | 1 |
| `IK.Joint` | 0 | 0 | 0 | 0 |
| `IK.Skeleton` | 1 | 0 | 0 | 1 |
| `IK.SliderConstraint` | 1 | 0 | 0 | 1 |
| `IK.TypedConstraint` | 1 | 0 | 0 | 1 |
| `Int16BufferAttribute` | 0 | 0 | 0 | 0 |
| `Int32BufferAttribute` | 0 | 0 | 0 | 0 |
| `Int8BufferAttribute` | 0 | 0 | 0 | 0 |
| `KdTree` | 5 | 0 | 0 | 5 |
| `Line` | 17 | 1 | 12 | 4 |
| `Mat3` | 22 | 0 | 0 | 22 |
| `Mat4` | 37 | 0 | 0 | 37 |
| `MeshTool` | 4 | 1 | 0 | 3 |
| `Path` | 18 | 7 | 0 | 11 |
| `Plane` | 27 | 7 | 7 | 13 |
| `Point` | 1 | 0 | 0 | 1 |
| `PolyTree` | 5 | 2 | 0 | 3 |
| `Polygon` | 5 | 3 | 1 | 1 |
| `Polyline` | 12 | 5 | 2 | 5 |
| `QuadTree` | 5 | 0 | 0 | 5 |
| `Quat` | 26 | 0 | 0 | 26 |
| `Ray` | 18 | 1 | 12 | 5 |
| `Rectangle` | 11 | 0 | 7 | 4 |
| `Robust.HVec3` | 24 | 0 | 0 | 24 |
| `Robust.Plane` | 4 | 0 | 0 | 4 |
| `Robust.Vec` | 10 | 0 | 0 | 10 |
| `Segment` | 17 | 2 | 10 | 5 |
| `Shape` | 9 | 3 | 1 | 5 |
| `Sphere` | 18 | 0 | 11 | 7 |
| `ThreeBSP` | 5 | 0 | 0 | 5 |
| `Tree` | 3 | 0 | 0 | 3 |
| `Triangle` | 13 | 0 | 9 | 4 |
| `Uint16BufferAttribute` | 0 | 0 | 0 | 0 |
| `Uint32BufferAttribute` | 0 | 0 | 0 | 0 |
| `Uint8BufferAttribute` | 0 | 0 | 0 | 0 |
| `Uint8ClampedBufferAttribute` | 0 | 0 | 0 | 0 |
| `Vec2` | 49 | 0 | 0 | 49 |
| `Vec3` | 91 | 1 | 13 | 77 |
| `Vec4` | 45 | 0 | 0 | 45 |
| `Voronoi` | 5 | 4 | 0 | 1 |
| `vecs` | 23 | 0 | 0 | 23 |

运行 `npm run api:check -- --write` 更新；CI 检查清单是否随公开接口和演示标注同步。下一步优先补矩阵法线/投影、几何变换与缓冲属性等有独立计算语义的方法，参见[本轮复审](./review-0.1.3.md)。
