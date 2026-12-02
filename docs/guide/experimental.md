# 高精度、实体、IK 与 GIS

0.1.1 将原实验目录接入可调用 API、严格类型检查和测试。领域同名类型放在 `Robust / CSG / IK / GIS` 命名空间，避免与主库几何名称冲突。

## Decimal 与实体布尔

```ts
import { HVec3, Robust, CSG } from '@xort/cga';
const point = new HVec3('0.1', '0.2', '0.3');
point.add(new HVec3('0.2', 0, 0));
console.log(point.toJSON()); // ['0.3', '0.2', '0.3']

const plane = new Robust.Plane(new Robust.Vec(0, 0, 2), new Robust.Vec(0, 0, 4));
console.log(plane.signedDistanceTo(new Robust.Vec(0,0,5)).toString()); // 3

const vertices = [new HVec3(), new HVec3(1,0,0), new HVec3(0,1,0), new HVec3(0,0,1)];
const faces = [[0,2,1],[0,1,3],[0,3,2],[1,2,3]];
const solid = new CSG.BSP(faces.map(face => new CSG.Polygon(face.map(i => vertices[i]))));
const moved = new CSG.BSP(solid.toPolygons().map(face =>
    new CSG.Polygon(face.vertices.map(p => p.add(new HVec3('0.25',0,0))))));
const union = solid.union(moved);
const intersection = solid.intersect(moved);
const difference = solid.sub(moved); // subtract 为同义方法
```

HVec3 为可变三维向量，分量始终为 Decimal；不要先把长十进制字符串转成 number。Decimal 来自 `@xort/cga` 内部 BigInt 内核（默认 20 位有效数字），用 `Decimal.set({ precision: 50 })` 配置，更改全局精度会影响后续运算；需要恢复原配置，尤其是在共享演示或应用中。有限十进制子集、范围和迁移见[内部算法](./internal-algorithms.md)。零向量归一化保持零，除零和维度不匹配抛错。`toJSON` 输出字符串以保留精度。

`Robust.Vec` 支持任意维度点积、加减和长度，叉积限定三维。`Robust.Plane` 使用单位法线及 `n·p+w=0`。

CSG 输入须为闭合实体的一致外向凸面，多边形的 `epsilon` 默认 `1e-15` 模型单位。BSP 构建、裁剪和反转不修改传入面；运算返回新实体，可用 `toPolygons()` 取独立面副本。Decimal 提高坐标运算精度，容差分类仍须匹配模型尺度。大型 BSP 的面片数量和递归深度取决于输入拓扑。

Three.js 用户可用 `new ThreeBSP(bufferGeometryOrMesh)` 适配。Mesh 的世界矩阵烘焙进顶点，输出处于世界坐标；输出包含位置和几何法线，原网格的材质分组、UV 和顶点材质不会自动传递。

## IK 骨链与约束

```ts
import { IK, v3 } from '@xort/cga';
const skeleton = IK.Skeleton.fromPoints([v3(),v3(1,0,0),v3(2,0,0)]);
skeleton.chain[0].constraints.push(new IK.HingeConstraint(v3(0,0,1),0,Math.PI/2));
const solver = new IK.CCDSolver();
const result = solver.solve(skeleton,v3(1,1,0),{iterations:100,tolerance:1e-5});
console.log(result); // {converged, iterations, distance}
```

每个 Skeleton 表示一条连接骨链，分支分别建链。Bone 的 start/end 为共享 Joint，位置为世界坐标；旋转求解保持骨长和根位置，最终同步 Bone.matrix。不可达或受约束目标返回 `converged:false`，不伪造成功。完全共线且目标在链内时使用确定性的可行扰动解除停滞。

每个关节使用一个铰链或滑块；组合自由度用多个关节建模。铰链的 minAngle/maxAngle 为弧度、相对初始状态的累计限制；滑块的 min/max 为模型单位位移，滑块允许对应骨长变化。约束默认局部空间，`space=IK.ISpace.Globe` 表示世界空间；局部轴随骨骼和约束矩阵变换。不要让多根骨骼共享同一个有累计状态的约束实例。旧拼写 `contraints`、`HingeContraint` 保留别名。

## GIS 数学

`GIS.Cartographic` 使用经度/纬度弧度、WGS84 高度米；`fromDegrees` 是显式角度入口。ECEF 使用 X=0°E、Y=90°E、Z=北极。两个历史 Cartographic 路径导向同一个实现。

```ts
import { GIS } from '@xort/cga';
const c = GIS.Cartographic.fromDegrees(116.4,39.9,50);
const xyz = GIS.Ellipsoid.WGS84.cartographicToCartesian(c);
const restored = GIS.Ellipsoid.WGS84.cartesianToCartographic(xyz);
const geodesic = new GIS.EllipsoidGeodesic(undefined,
    GIS.Cartographic.fromDegrees(0,0),GIS.Cartographic.fromDegrees(180,0));
console.log(geodesic.surfaceDistance); // 约 20003931.459 米
const halfway = geodesic.interpolateUsingFraction(0.5);
```

椭球中心没有唯一经纬度，反算返回 undefined。测地线使用仓库内严格类型的 [Karney TS 移植](./internal-algorithms.md)，不依赖 GeographicLib npm 包，覆盖对跖点；要求绕 Z 轴的旋转椭球，距离忽略起终点高度。任意非有限输入会被拒绝。

`GeographicTilingScheme` 默认 2×1 根瓦片、全球经纬范围，Y 从北往南。`tileXYToRectangle`、`positionToTileXY` 校验坐标/层数；日期变更线范围使用 west>east 表示。高层数用 `2**level`，超过安全整数范围报错。

## 任务、影像与地形

```ts
const task = new GIS.TaskProcessor<number,number>(value => value * 2, 2);
console.log(await task.scheduleTask(3)); // 6
task.destroy();

const imagery = new GIS.UrlTemplateImageryProvider({url:'https://example.org/{z}/{x}/{y}.png'});
const terrain = new GIS.DcTerrainProvider({url:'https://example.org/terrain/{z}/{x}/{y}.json'});
```

URL 示例需替换为自己的服务。影像支持 `{x}/{y}/{z}/{reverseY}/{s}/{width}/{height}`，可注入 fetch 和 decodeImage。浏览器优先 ImageBitmap，再使用 Image；无图像解码环境返回 Blob。KTX/CRN 需要注入相应解码器。请求接受 `{signal}`，HTTP 错误和解码错误进入 Promise 拒绝。

DcTerrainProvider 的瓦片协议为 JSON：`{width,height,buffer:number[],heightScale?,heightOffset?}`。采样行从北到南、列从西到东，至少 2×2，长度严格匹配；高度做双线性插值。`HeightmapTerrainData.createMesh` 生成 ECEF 网格。EllipsoidTerrainProvider 表示真实的零高参考椭球。

TaskProcessor 可接收异步函数、模块 Worker URL 或实现 TaskWorker 的适配器。达到并发上限返回 undefined，由调用方稍后重试；Worker 协议请求 `{id,parameters}`、响应 `{id,result}` 或 `{id,error}`。销毁拒绝未完成任务并移除监听器，Worker 异常清理对应任务，不依赖不存在的 Cesium 引导脚本。

## Globe 数据与渲染接口

```ts
const globe = new GIS.Globe();
globe.imageryLayers.addImageryProvider(imagery);
globe.terrainProvider = terrain;
await globe.update({maximumLevel:2,maximumTiles:128,
    renderTile: data => { /* 将 data.mesh 与 data.imagery 交给宿主渲染器 */ }});
const height = globe.getHeight(c);
globe.destroy();
```

Globe 负责瓦片选择、加载、缓存、网格和影像资源生命周期。GLSL 源由 GlobeSurfaceShaderSet 提供，GPU 编译和绘制由宿主负责。影像与地形采用同一瓦片方案；不匹配时明确报错。图层提供增删、移动、可见性和事件，使用 collection.show 修改可见性以使缓存失效。选中瓦片优先保留，缓存预算低于正在显示瓦片数时不会驱逐正在显示的瓦片。

`tilesLoaded` 表示当前加载任务已完成；请求失败会拒绝 update 并将瓦片置为 FAILED。替换地形提供器会清理缓存并重建根瓦片。`getHeight` 优先最高层已加载地形，无数据返回 undefined，参考椭球提供器可直接返回 0。`pick(ray)` 求参考椭球交点；它不会把参考面交点当作已加载地形表面的交点。
