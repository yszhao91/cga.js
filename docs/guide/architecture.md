# 架构与工程约定

本轮 0.1.2 包含主库及全部实验模块。源码、文档、发行格式和浏览器行为共同验收，进度见[缺口清单](./gaps.md)。

| 层 | 职责 |
| --- | --- |
| `src/math` | 数值类型；内部 BigInt Decimal 支撑 HVec3 / Robust / CSG |
| `src/struct/3d` | 几何数据、固定顶点、统一查询、路径和 Shape |
| `src/alg/queries.ts` | 线性约束、三角形、包围盒和圆体内核 |
| `src/alg/curved.ts` | 圆弧多项式候选、自适应界、圆盘 GJK |
| `src/alg/query.ts` | 稳定 kind、几何体查询协议和双向分派；不反向依赖具体几何类 |
| `src/alg` | 平面布尔、剖分、点云、曲线、挤压和网格切割 |
| `src/struct` | 通用树、二叉索引、KdTree、QuadTree、BSP 与多边形层次 |
| `src/robust / src/csg` | 高精度向量、平面和实体布尔 |
| `src/IKanimation` | 骨链数据、约束和 CCD 求解 |
| `src-gis` | ECEF、椭球、测地线、异步提供器、任务、缓存和四叉树 |
| `src/render` | CPU 几何和属性容器、事件；不创建 GPU 上下文 |
| `src/three.ts` | 可选 Three.js 查看器、材质、效果和 BufferGeometry CSG 适配 |
| `src/shader` | 可选着色器文本入口和原始 GLSL 资源 |

`GeometryQuery<T>` 规定坐标所有权、克隆、点距离、统一 `queryDistance` 和数据序列化。查询结果的最近点和参数为二元组。Vec3 的 `distanceTo` 保留数值向量语义。

类型依赖使用 `import type`；渲染与算法之间不通过类型导入触发初始化。统一分派调用曲线和组合几何提供的查询方法，避免基础向量依赖全部领域模块。

高精度、CSG、IK、GIS 通过主入口命名空间导出，避免不同领域的 Plane、Polygon、BSP、Rectangle 名称冲突。Three.js 通过独立子路径和可选 peer dependency 提供；导入主包不加载 Three.js。浏览器查看器没有导入时创建 DOM 的副作用，动画、事件与 GPU 资源具有显式生命周期。

所有 `src/**/*.ts` 和 `src-gis/**/*.ts` 纳入严格 TypeScript 检查。`source:check` 检查遗漏文件和空方法。ES2022 源码由 Vite 8 构建 ESM/CJS/UMD，TypeScript 7 和 Rollup 4 汇总各入口声明。历史路径通过适配或转发复用同一实现。

测试包括解析解、随机穷举对照、输入不变性、退化行为、网格面积/体积、CSG 体积、约束骨长、GIS 反算、真实 HTTP 和 Worker、ESM/CJS、浏览器材质和 15 组 GLSL 编译。浏览器还读回 GPU 距离计算像素并验证清理行为。

CI 的库验证覆盖 Linux/Windows 和 Node.js 22/24/26；浏览器任务运行 Chromium。文档使用锁定的 VitePress 2 alpha、Vue 3，构建与交互均检查。依赖版本以 lockfile 固定，审核快照不能替代后续 `npm audit`。

每轮先同步版本规划、README、CHANGELOG、迁移、API 和验收表，再提交。规则与百进制递增见[发布指南](./releasing.md)。

全部可操作案例见[算法交互示例](./playground.md)和[公开入口覆盖表](./demo-coverage.md)。本轮内核范围与复杂度见[自有多边形内核](./polygon-kernels.md)。

## 算法实现约束

核心算法全部为内部 TypeScript，核心包零运行时依赖。`algorithms:check` 校验源码导入、旧 JS/WASM 和依赖声明；核心构建检查实际模块图；`package:check` 实际安装 tarball 并确认没有拉取任何运行时子包。可选 Three.js 仅进入显示适配器，GPU 源码保持 GLSL。[内部内核、来源和适用范围](./internal-algorithms.md)。
