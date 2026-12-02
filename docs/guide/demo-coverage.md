# 算法示例覆盖清单（0.1.3）

由 `npm run demos:check` 从实际包导出和示例目录生成。94 个可交互案例覆盖 184 个公开计算入口、类/命名空间及 GLSL 模块。常量、类型声明、简单属性访问和每个类的重载不单独计数；几何距离案例另覆盖全部 **15 × 15 = 225** 种有序组合。这里表示入口有示例，数值正确性仍由解析、随机与退化测试验证。

新增公开入口却没有示例时，检查会失败。浏览器检查会逐例运行、修改数值参数并重置，同时验证全部几何组合。

| 公开入口 | 可操作示例 |
| --- | --- |
| `ArrayObject` | [集合分类、去重与扁平化](./playground.html#array-utilities) |
| `BSP` | [BSP 点集分区](./playground.html#tree-bsp) |
| `BTree` | [有序树插入、删除与查找](./playground.html#tree-btree) |
| `Box` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `BufferAttribute` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `BufferGeometry` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `Capsule` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `Circle` | [全部几何体距离与求交](./playground.html#geometry-distance) · [圆弧范围、构造与最近点](./playground.html#circle-arc) · [三点圆与两种圆弧构造](./playground.html#circle-construction) |
| `Color` | [颜色混合与色彩空间](./playground.html#color) |
| `ConvexHull` | [共面点集凸包](./playground.html#convex-hull) |
| `Curve` | [Catmull–Rom 曲线](./playground.html#curve-catmull) |
| `Decimal` | [任意精度向量与平面投影](./playground.html#precision-projection) |
| `Delaunator` | [Delaunay 三角网 · Delaunator](./playground.html#delaunay-delaunator) |
| `Delaunay` | [Delaunay 三角网 · Delaunay](./playground.html#delaunay-delaunay) · [Voronoi 单元、邻居与最近站点](./playground.html#voronoi) |
| `DelaunaySlow` | [Delaunay 三角网 · DelaunaySlow](./playground.html#delaunay-delaunayslow) |
| `Disk` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `Distance` | [数值距离与投影旧入口](./playground.html#numeric-distance) |
| `Euler` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `EventHandler` | [影像图层排序与事件](./playground.html#events-layers) |
| `Extrude` | [路径扫掠 · Miter](./playground.html#extrude-miter) · [路径扫掠 · Round](./playground.html#extrude-round) · [路径扫掠 · Square](./playground.html#extrude-square) · [历史挤压入口与 BufferGeometry](./playground.html#legacy-extrusion) |
| `Float32BufferAttribute` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `Float64BufferAttribute` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `Frustum` | [透视视锥体、剔除与线段裁剪](./playground.html#frustum) |
| `HVec3` | [高精度实体布尔 · union](./playground.html#csg-union) · [高精度实体布尔 · intersect](./playground.html#csg-intersect) · [高精度实体布尔 · subtract](./playground.html#csg-subtract) · [任意精度向量与平面投影](./playground.html#precision-projection) |
| `Int16BufferAttribute` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `Int32BufferAttribute` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `Int8BufferAttribute` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `KdTree` | [KdTree 最近邻与范围查询](./playground.html#tree-kdtree) |
| `Line` | [全部几何体距离与求交](./playground.html#geometry-distance) · [直线与平面交点](./playground.html#intersect-line-plane) |
| `Mat3` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `Mat4` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `MeshTool` | [带孔三角剖分与法线投影](./playground.html#triangulation) · [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `Path` | [路径里程、重采样与切片](./playground.html#path-mileage) |
| `Plane` | [全部几何体距离与求交](./playground.html#geometry-distance) · [直线与平面交点](./playground.html#intersect-line-plane) · [射线与平面交点](./playground.html#intersect-ray-plane) · [线段与平面交点](./playground.html#intersect-segment-plane) · [网格平面切割与封口](./playground.html#mesh-split) · [线段、三角形与凸多边形切分](./playground.html#plane-polygon-split) · [切割封口与体积守恒](./playground.html#mesh-split-volume) |
| `Point` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `PolyTree` | [轮廓树、孔洞与岛](./playground.html#tree-polytree) |
| `Polygon` | [全部几何体距离与求交](./playground.html#geometry-distance) · [多边形偏移 · Miter](./playground.html#offset-miter) · [多边形偏移 · Round](./playground.html#offset-round) · [多边形偏移 · Square](./playground.html#offset-square) · [带孔多边形包含与距离](./playground.html#polygon-containment) |
| `Polyline` | [全部几何体距离与求交](./playground.html#geometry-distance) · [多边形偏移 · Miter](./playground.html#offset-miter) · [多边形偏移 · Round](./playground.html#offset-round) · [多边形偏移 · Square](./playground.html#offset-square) · [开放折线描边与圆角](./playground.html#polyline-offset) · [轮廓去噪与折线简化](./playground.html#polygon-clean) · [自交多边形整理](./playground.html#polygon-simplify) |
| `QuadTree` | [QuadTree 最近邻与范围查询](./playground.html#tree-quadtree) |
| `Quat` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `QuatTree` | [QuadTree 最近邻与范围查询](./playground.html#tree-quadtree) |
| `Ray` | [全部几何体距离与求交](./playground.html#geometry-distance) · [射线与平面交点](./playground.html#intersect-ray-plane) |
| `Rectangle` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `Segment` | [全部几何体距离与求交](./playground.html#geometry-distance) · [线段与平面交点](./playground.html#intersect-segment-plane) · [线段相交与共线重叠](./playground.html#segment-intersection) |
| `Shape` | [全部几何体距离与求交](./playground.html#geometry-distance) · [带孔多边形包含与距离](./playground.html#polygon-containment) · [凹多边形与多个孔洞](./playground.html#triangulation-multiple-holes) |
| `Sphere` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `ToDegrees` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `Tree` | [有序树插入、删除与查找](./playground.html#tree-btree) |
| `Triangle` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `Uint16BufferAttribute` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `Uint32BufferAttribute` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `Uint8BufferAttribute` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `Uint8ClampedBufferAttribute` | [网格属性、法线与边界](./playground.html#buffer-geometry) |
| `Vec2` | [向量点积、叉积、投影与反射](./playground.html#vector-operations) |
| `Vec3` | [全部几何体距离与求交](./playground.html#geometry-distance) · [向量点积、叉积、投影与反射](./playground.html#vector-operations) |
| `Vec4` | [向量点积、叉积、投影与反射](./playground.html#vector-operations) |
| `Voronoi` | [Voronoi 单元、邻居与最近站点](./playground.html#voronoi) |
| `angle` | [向量点积、叉积、投影与反射](./playground.html#vector-operations) |
| `applyMatrix4` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `applyQuat` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `approximateEqual` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `boundingBox` | [点集投影、镜像与平面识别](./playground.html#pointset-projection) |
| `calcCircleFromThreePoint` | [圆弧范围、构造与最近点](./playground.html#circle-arc) · [三点圆与两种圆弧构造](./playground.html#circle-construction) |
| `calculateVolume` | [轮廓缝合与封口](./playground.html#link-profiles) · [切割封口与体积守恒](./playground.html#mesh-split-volume) |
| `ceilPowerOfTwo` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `circle` | [全部几何体距离与求交](./playground.html#geometry-distance) · [三点圆与两种圆弧构造](./playground.html#circle-construction) |
| `circleDistance` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `clamp` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `classify` | [集合分类、去重与扁平化](./playground.html#array-utilities) |
| `cleanPolygon` | [轮廓去噪与折线简化](./playground.html#polygon-clean) |
| `clipPolygons` | [多边形交集](./playground.html#polygon-intersection) · [多边形并集](./playground.html#polygon-union) · [多边形差集](./playground.html#polygon-difference) · [多边形异或](./playground.html#polygon-xor) · [布尔运算的孔洞、共边和分离轮廓](./playground.html#polygon-topology) |
| `clone` | [点集投影、镜像与平面识别](./playground.html#pointset-projection) |
| `closestPair` | [三维最近点对](./playground.html#closest-pair) |
| `compose` | [无序线段链拼接](./playground.html#segment-compose) |
| `convexHull` | [共面点集凸包](./playground.html#convex-hull) |
| `convexHull3D` | [三维凸包与朝外面](./playground.html#convex-hull-3d) · [凸包维度与退化输入](./playground.html#hull-degeneracy) |
| `disk` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `diskDistance` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `distance` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `euler` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `extrude` | [路径扫掠 · Miter](./playground.html#extrude-miter) · [路径扫掠 · Round](./playground.html#extrude-round) · [路径扫掠 · Square](./playground.html#extrude-square) · [带孔截面与闭合路径扫掠](./playground.html#extrude-holes-closed) |
| `extrudeNext` | [路径扫掠 · Miter](./playground.html#extrude-miter) · [路径扫掠 · Round](./playground.html#extrude-round) · [路径扫掠 · Square](./playground.html#extrude-square) |
| `extrudeToGeometryBuffer` | [历史挤压入口与 BufferGeometry](./playground.html#legacy-extrusion) |
| `extrude_obsolete` | [历史挤压入口与 BufferGeometry](./playground.html#legacy-extrusion) |
| `flat` | [集合分类、去重与扁平化](./playground.html#array-utilities) |
| `floorPowerOfTwo` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `forall` | [集合分类、去重与扁平化](./playground.html#array-utilities) |
| `geometryFromJSON` | [几何数据序列化与独立克隆](./playground.html#geometry-serialization) |
| `intersects` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `isInOnePlane` | [点集投影、镜像与平面识别](./playground.html#pointset-projection) |
| `isPowerOfTwo` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `lerp` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `line` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `linkSide` | [轮廓缝合与封口](./playground.html#link-profiles) |
| `linkSides` | [轮廓缝合与封口](./playground.html#link-profiles) |
| `linkToGeometry` | [轮廓缝合与封口](./playground.html#link-profiles) |
| `linksToGeometry` | [轮廓缝合与封口](./playground.html#link-profiles) |
| `m3` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `m4` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `offsetPaths` | [多边形偏移 · Miter](./playground.html#offset-miter) · [多边形偏移 · Round](./playground.html#offset-round) · [多边形偏移 · Square](./playground.html#offset-square) · [斜线描边与端盖对比](./playground.html#offset-open-caps) |
| `pointsCollinear` | [点集投影、镜像与平面识别](./playground.html#pointset-projection) |
| `projectOnPlane` | [点集投影、镜像与平面识别](./playground.html#pointset-projection) |
| `quat` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `randFloat` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `randInt` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `recognitionPlane` | [点集投影、镜像与平面识别](./playground.html#pointset-projection) |
| `reverseOnPlane` | [点集投影、镜像与平面识别](./playground.html#pointset-projection) |
| `rotate` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `rotateByUnitVectors` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `scale` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `segment` | [全部几何体距离与求交](./playground.html#geometry-distance) |
| `sign` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `simplifyPointList` | [轮廓去噪与折线简化](./playground.html#polygon-clean) |
| `simplifyPolygon` | [自交多边形整理](./playground.html#polygon-simplify) |
| `smootherstep` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `smoothstep` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `splitPlaneGeometry` | [网格平面切割与封口](./playground.html#mesh-split) |
| `toFixed` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `toFixedAry` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `toGeometryBuffer` | [轮廓缝合与封口](./playground.html#link-profiles) |
| `toRadians` | [标量插值、缓动、舍入与幂](./playground.html#scalar-functions) |
| `translate` | [矩阵组合、求逆与四元数插值](./playground.html#matrix-transform) |
| `triangulation` | [带孔三角剖分与法线投影](./playground.html#triangulation) · [微小模型单位下的带孔剖分](./playground.html#triangulation-scale) · [凹多边形与多个孔洞](./playground.html#triangulation-multiple-holes) |
| `unique` | [集合分类、去重与扁平化](./playground.html#array-utilities) |
| `v2` | [向量点积、叉积、投影与反射](./playground.html#vector-operations) |
| `v3` | [向量点积、叉积、投影与反射](./playground.html#vector-operations) |
| `v4` | [向量点积、叉积、投影与反射](./playground.html#vector-operations) |
| `vecs` | [扁平向量数组运算](./playground.html#packed-vectors) |
| `vectorCompare` | [点集投影、镜像与平面识别](./playground.html#pointset-projection) |
| `GIS.Cartographic` | [GIS 经纬度与椭球坐标](./playground.html#gis-coordinates) |
| `GIS.DcImageryProvider` | [影像图层排序与事件](./playground.html#events-layers) · [影像 URL 模板与真实资源加载](./playground.html#gis-imagery) |
| `GIS.DcTerrainProvider` | [地形提供器与异步瓦片加载](./playground.html#gis-terrain-provider) |
| `GIS.Ellipsoid` | [GIS 经纬度与椭球坐标](./playground.html#gis-coordinates) |
| `GIS.EllipsoidGeodesic` | [椭球测地线与跨日期线](./playground.html#gis-geodesic) |
| `GIS.EllipsoidTerrainProvider` | [高程网格与双线性插值](./playground.html#gis-heightmap) |
| `GIS.GVec3` | [GIS 经纬度与椭球坐标](./playground.html#gis-coordinates) |
| `GIS.GeographicTilingScheme` | [地理瓦片划分与定位](./playground.html#gis-tiling) |
| `GIS.Globe` | [Globe 四叉树、加载与拾取](./playground.html#gis-globe) |
| `GIS.GlobeSurfaceShaderSet` | [Globe 四叉树、加载与拾取](./playground.html#gis-globe) |
| `GIS.GlobeSurfaceTileProvider` | [Globe 四叉树、加载与拾取](./playground.html#gis-globe) |
| `GIS.HeightmapTerrainData` | [高程网格与双线性插值](./playground.html#gis-heightmap) |
| `GIS.ImageryLayer` | [影像图层排序与事件](./playground.html#events-layers) |
| `GIS.ImageryLayerCollection` | [影像图层排序与事件](./playground.html#events-layers) |
| `GIS.ImageryProvider` | [影像图层排序与事件](./playground.html#events-layers) · [影像 URL 模板与真实资源加载](./playground.html#gis-imagery) |
| `GIS.QuadtreePrimitive` | [Globe 四叉树、加载与拾取](./playground.html#gis-globe) |
| `GIS.QuadtreeTile` | [地理瓦片划分与定位](./playground.html#gis-tiling) |
| `GIS.Rectangle` | [地理瓦片划分与定位](./playground.html#gis-tiling) |
| `GIS.TaskProcessor` | [任务处理器、并发限制与取消](./playground.html#task-processor) · [真实 Web Worker 与转移缓冲区](./playground.html#task-worker) |
| `GIS.TerrainProvider` | [高程网格与双线性插值](./playground.html#gis-heightmap) |
| `GIS.UrlTemplateImageryProvider` | [影像 URL 模板与真实资源加载](./playground.html#gis-imagery) |
| `IK.Bone` | [逆运动学 · 自由 CCD](./playground.html#ik-free) · [逆运动学 · 限位铰链](./playground.html#ik-hinge) · [逆运动学 · 滑动关节](./playground.html#ik-slider) |
| `IK.CCDSolver` | [逆运动学 · 自由 CCD](./playground.html#ik-free) · [逆运动学 · 限位铰链](./playground.html#ik-hinge) · [逆运动学 · 滑动关节](./playground.html#ik-slider) |
| `IK.HingeConstraint` | [逆运动学 · 限位铰链](./playground.html#ik-hinge) |
| `IK.HingeContraint` | [逆运动学 · 限位铰链](./playground.html#ik-hinge) |
| `IK.Joint` | [逆运动学 · 自由 CCD](./playground.html#ik-free) · [逆运动学 · 限位铰链](./playground.html#ik-hinge) · [逆运动学 · 滑动关节](./playground.html#ik-slider) |
| `IK.Skeleton` | [逆运动学 · 自由 CCD](./playground.html#ik-free) · [逆运动学 · 限位铰链](./playground.html#ik-hinge) · [逆运动学 · 滑动关节](./playground.html#ik-slider) |
| `IK.SliderConstraint` | [逆运动学 · 滑动关节](./playground.html#ik-slider) |
| `IK.TypedConstraint` | [逆运动学 · 自由 CCD](./playground.html#ik-free) · [逆运动学 · 限位铰链](./playground.html#ik-hinge) · [逆运动学 · 滑动关节](./playground.html#ik-slider) |
| `CSG.BSP` | [高精度实体布尔 · union](./playground.html#csg-union) · [高精度实体布尔 · intersect](./playground.html#csg-intersect) · [高精度实体布尔 · subtract](./playground.html#csg-subtract) |
| `CSG.CSG` | [高精度实体布尔 · union](./playground.html#csg-union) · [高精度实体布尔 · intersect](./playground.html#csg-intersect) · [高精度实体布尔 · subtract](./playground.html#csg-subtract) |
| `CSG.CSGPolygon` | [高精度实体布尔 · union](./playground.html#csg-union) · [高精度实体布尔 · intersect](./playground.html#csg-intersect) · [高精度实体布尔 · subtract](./playground.html#csg-subtract) |
| `CSG.Node` | [高精度实体布尔 · union](./playground.html#csg-union) · [高精度实体布尔 · intersect](./playground.html#csg-intersect) · [高精度实体布尔 · subtract](./playground.html#csg-subtract) |
| `CSG.Polygon` | [高精度实体布尔 · union](./playground.html#csg-union) · [高精度实体布尔 · intersect](./playground.html#csg-intersect) · [高精度实体布尔 · subtract](./playground.html#csg-subtract) |
| `Robust.HVec3` | [任意精度向量与平面投影](./playground.html#precision-projection) |
| `Robust.Plane` | [任意精度向量与平面投影](./playground.html#precision-projection) |
| `Robust.Vec` | [任意精度向量与平面投影](./playground.html#precision-projection) |
| `BreathLight` | [BreathLight 呼吸扩散效果](./playground.html#breath-light) |
| `DiamondShader` | [DiamondShader 折射材质](./playground.html#diamond-shader) |
| `GLView` | [GLView 渲染与销毁](./playground.html#glview) |
| `ThreeBSP` | [Three.js 网格实体布尔适配](./playground.html#three-bsp) |
| `shaders.noise.cellular2D` | [GLSL 噪声 · cellular2D](./playground.html#shader-cellular2d) |
| `shaders.noise.cellular2x2` | [GLSL 噪声 · cellular2x2](./playground.html#shader-cellular2x2) |
| `shaders.noise.cellular2x2x2` | [GLSL 噪声 · cellular2x2x2](./playground.html#shader-cellular2x2x2) |
| `shaders.noise.cellular3D` | [GLSL 噪声 · cellular3D](./playground.html#shader-cellular3d) |
| `shaders.noise.classicnoise2D` | [GLSL 噪声 · classicnoise2D](./playground.html#shader-classicnoise2d) |
| `shaders.noise.classicnoise3D` | [GLSL 噪声 · classicnoise3D](./playground.html#shader-classicnoise3d) |
| `shaders.noise.classicnoise4D` | [GLSL 噪声 · classicnoise4D](./playground.html#shader-classicnoise4d) |
| `shaders.noise.noise2D` | [GLSL 噪声 · noise2D](./playground.html#shader-noise2d) |
| `shaders.noise.noise3D` | [GLSL 噪声 · noise3D](./playground.html#shader-noise3d) |
| `shaders.noise.noise3Dgrad` | [GLSL 噪声 · noise3Dgrad](./playground.html#shader-noise3dgrad) |
| `shaders.noise.noise4D` | [GLSL 噪声 · noise4D](./playground.html#shader-noise4d) |
| `shaders.noise.psrdnoise2D` | [GLSL 噪声 · psrdnoise2D](./playground.html#shader-psrdnoise2d) |
| `shaders.cga` | [CGA 有符号距离场与布尔](./playground.html#shader-cga) |
| `shaders.common` | [GPU 线段距离场](./playground.html#shader-distance) |
