# 快速开始

面向 Node.js 和浏览器的几何查询与网格工具，核心零运行时依赖。

```sh
npm install @xort/cga
```

```js
import { v3, Segment, distance } from '@xort/cga';
const result = distance(v3(1, 2, 0), new Segment(v3(), v3(4, 0, 0)));
console.log(result.distance);   // 2
console.log(result.parameters); // [0, 0.25]
```

查询统一返回 `distance`、`distanceSqr`、`closests` 和 `parameters`，顺序与操作数一致。查询保留输入，构造与克隆拥有独立坐标。

| 需要什么 | 查看 |
| --- | --- |
| 距离、相交、多边形、点集 | [API](./api.md) |
| Decimal、CSG、IK、GIS | [领域模块](./experimental.md) |
| 路径、扫掠、切割、Three.js | [网格](./meshes.md) |
| 可运行示例 | [演示](./playground.md) · [图册](./gallery.md) |

CommonJS 使用 `require('@xort/cga')`。浏览器全局版本为 `build/@xort_cga.js`，ESM 为 `build/cga.esm.js`。可选适配入口为 `@xort/cga/three` 与 `@xort/cga/shaders`。
