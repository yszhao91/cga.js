# 快速开始（0.1.3）

cga.js 提供距离与最近点、求交、平面切割、多边形布尔、三角剖分和点集算法。核心计算可在 Node.js 与浏览器运行。

```sh
npm install @xort/cga
```

```ts
import { v3, Segment, Plane, distance } from '@xort/cga';

const point = v3(1, 2, 0);
const segment = new Segment(v3(), v3(4, 0, 0));
const result = distance(point, segment);
console.log(result.distance); // 2
console.log(result.parameters); // [0, 0.25]

const plane = new Plane(v3(0, 1, 0), -1); // y = 1
console.log(plane.signedDistanceToPoint(point)); // 1
```

所有距离结果均包含 `distance / distanceSqr / closests / parameters`。最近点顺序始终是调用者、参数对象；`Plane` 方程统一为 `n·p + w = 0`。

- [算法与接口](./api.md)：构造、参数约定、算法范围与边界。
- [迁移说明](./migration.md)：平面数字距离、线段参数和旧方法名。
- [代码审核记录](./audit.md)：修复内容、测试方式和实验模块。

点、直线、射线、线段、平面、三角形、矩形、球体、胶囊体和轴对齐包围盒支持通过 `distance(a, b)` 查询全部两两组合。圆弧、圆盘、折线、多边形和带孔 Shape 同样接入组合距离。所有几何体共有 queryDistance；迭代曲线查询可设置容差并报告误差界。

新增的 CSG、IK、GIS 和高精度接口见[模块指南](./experimental.md)，网格及渲染适配见[网格指南](./meshes.md)。当前 npm 发布状态见[版本状态](../release-status.md)。

## 浏览器版本

从仓库执行 `npm ci && npm run build` 后引入 UMD 文件：

```html
<script src="./build/@xort_cga.js"></script>
<script>
    const result = cga.distance(cga.v3(1, 2, 0), new cga.Segment(cga.v3(), cga.v3(4, 0, 0)));
    console.log(result.distance);
</script>
```

[打开算法交互示例](./playground.md)，按分类选择算法并修改参数。每例提供真实图形、计算结果及可复制代码；旧距离演示地址继续可用。完整目录见[示例覆盖清单](./demo-coverage.md)。

多边形布尔、偏移与带孔三角剖分采用自有 TypeScript 内核，详见[内核说明](./polygon-kernels.md)。

[真实演示图册](./gallery.md) · [复审与剩余能力](./review-0.1.3.md) · [方法级示例登记](./method-coverage.md)
