# 领域模块

领域类型使用 `Robust`、`CSG`、`IK`、`GIS` 命名空间，避免与核心几何重名。

## 高精度与 CSG

```js
import { HVec3, Robust } from '@xort/cga';
const point = new HVec3('0.1', '0.2', '0.3').add(new HVec3('0.2', 0, 0));
const plane = new Robust.Plane(new Robust.Vec(0, 0, 2), new Robust.Vec(0, 0, 4));
console.log(point.toJSON()); // ['0.3', '0.2', '0.3']
console.log(plane.signedDistanceTo(new Robust.Vec(0, 0, 5)).toString()); // 3
```

长十进制值应使用字符串。`HVec3` 可变，分量 Decimal 不可变。`Robust.Vec` 支持任意维度，叉积限定三维。[数值配置与边界](./internal-algorithms.md)。

`CSG.Polygon` 接受共面、凸且绕序一致的面；`new CSG.BSP(faces)` 构造闭合实体，`union / intersect / sub` 返回新实体并保留操作数。默认面容差为 `1e-15` 模型单位；BSP 开销取决于拓扑。可选 `ThreeBSP` 烘焙 Mesh 世界变换，不保留 UV 和材质分组。

## 逆运动学

```js
import { IK, v3 } from '@xort/cga';
const chain = IK.Skeleton.fromPoints([v3(), v3(1, 0, 0), v3(2, 0, 0)]);
chain.chain[0].constraints.push(new IK.HingeConstraint(v3(0, 0, 1), 0, Math.PI / 2));
console.log(new IK.CCDSolver().solve(chain, v3(1, 1, 0), { iterations: 100, tolerance: 1e-5 }));
```

一个 Skeleton 表示一条连接链，分支分别建模，关节位置使用世界坐标。铰链限制为相对初始状态的累计弧度；滑块限制为模型位移，可改变骨长。每个关节使用一个铰链或滑块，累计状态的约束实例不能共享。不可达目标返回 `converged: false`。

## GIS

```js
import { GIS } from '@xort/cga';
const position = GIS.Cartographic.fromDegrees(116.4, 39.9, 50);
const ecef = GIS.Ellipsoid.WGS84.cartographicToCartesian(position);
const line = new GIS.EllipsoidGeodesic(undefined,
    GIS.Cartographic.fromDegrees(0, 0), GIS.Cartographic.fromDegrees(180, 0));
console.log(ecef, line.surfaceDistance); // 距离约 20,003,931.459 米
```

经纬度内部使用弧度，WGS84 高度为米。ECEF 轴为 X=零经度、Y=东经 90°、Z=北极。椭球中心反算返回 `undefined`。测地线要求绕 Z 轴的旋转椭球，支持对跖点，距离忽略高度。

- `GeographicTilingScheme`：2×1 根瓦片，Y 从北向南；跨日期线矩形用 west > east 表示。
- `DcTerrainProvider`：JSON 瓦片 `{ width, height, buffer, heightScale?, heightOffset? }`，至少 2×2，按北到南采样；高度采用双线性插值。
- `UrlTemplateImageryProvider`：URL 模板、可注入 fetch/解码器与 AbortSignal；KTX/CRN 需宿主解码器。
- `TaskProcessor`：异步函数或 Worker；并发已满返回 `undefined`，销毁拒绝未完成任务。
- `Globe`：为宿主渲染器提供瓦片网格和影像；`pick` 查询参考椭球，`getHeight` 读取已加载地形。

[查看领域示例](./playground.md)。网络演示注入本地数据，真实使用前需替换服务地址。
