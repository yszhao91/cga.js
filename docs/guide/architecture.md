# 架构与工程约定

## 层次与职责

| 目录                 | 职责                                             |
| -------------------- | ------------------------------------------------ |
| `src/math`           | 向量、矩阵、四元数等数值结构                     |
| `src/struct/3d`      | 几何体数据、固定顶点集合、共同查询接口           |
| `src/alg/queries.ts` | 线性约束最小化、三角形、包围盒、圆体等计算内核   |
| `src/alg/query.ts`   | 按稳定 kind 分派，处理反向查询和统一相交判断     |
| `src/alg`            | 点集、平面多边形、剖分与网格算法                 |
| `src/struct`         | 树容器、二叉索引、三维 k-d tree、二维 quadtree   |
| `src/render`         | 可选的几何数据与网格构造，不依赖 WebGL 上下文    |
| `examples`           | 独立 Vite 演示，直接导入源码                     |
| `docs/.vitepress`    | Vue 3 文档主题和无 Three.js 依赖的交互查询演示   |
| `tests`              | 行为、随机对照、发行格式、ESM/CJS 消费者类型测试 |

面向对象 API 保留调用便利性，核心求解逻辑集中在纯计算函数中。几何体之间的反向查询交换两个最近点与参数，避免复制不同版本的算法。分派使用显式 kind，兼容代码压缩、子类以及 ESM/CJS 混合操作数。

## 数据封装

`Segment / Triangle / Rectangle` 使用 `FixedVertices`，不再继承 Array。顶点数量固定，仍支持 `shape[i]`、`length`、`map / forEach / slice`、迭代与 `toArray()`。没有 push/splice 等改变几何维数的方法。

构造器与 clone 拥有独立坐标。线段的方向、长度、中心以及矩形的轴和范围随当前顶点推导，直接编辑顶点也不会留下过期缓存。`set / copy` 用于整体更新并返回自身。

`DistanceResult` 的最近点和参数是长度固定的二元组；距离、平方距离和最近点不可缺失。数值辅助字段保留兼容用途，通用调用依赖公共字段。几何体共享 toJSON/geometryFromJSON 数据契约，反序列化校验参数，不依赖原型或函数名。

## 空间索引

- `BTree<T>` 使用可配置比较器和延迟重建的平衡二叉搜索树，支持重复键、精确查询和谓词查询。它是二叉索引，不是磁盘 B-tree。
- `KdTree` 提供三维 nearest/range，与穷举查询对照验证；批量构建使用递归中位数划分，复杂度约 O(n log² n)。
- `QuadTree` 提供 XY 平面的 nearest/range，按空间四分、容量和最大深度终止；保留历史别名 QuatTree。
- 坐标索引复制插入点与查询输出；使用 add/remove 后延迟重建。修改插入前的对象不会破坏索引。
- `Tree / PolyTree / BSP` 提供通用层级容器接口；后两者保留兼容名称，不伪装为已经验证的三维实体 BSP 或孔洞拓扑求解器。

## 包与工具链

源码采用 ES modules，目标为 ES2022；通过 package.json exports 分别提供原生 ESM、CommonJS 和对应声明（`.d.ts / .d.cts`）。`sideEffects: false` 允许消费端进行 tree shaking。构建使用 Vite 8，声明由 TypeScript 6 和 Rollup 4 汇总，生成 sourcemap。

TypeScript 6 是仍提供工具所需 JavaScript 编译器 API 的受支持版本；没有仅因主版本号更高而替换声明工具的底层编译器。文档使用固定版本的 VitePress 2 alpha（2.0.0-alpha.21），以配合 Vue 3 与 Vite 8；它是开发工具预发布版，lockfile 固定依赖，文档构建纳入 CI。

最低 Node.js 22.12，建议 Node.js 24。旧 Webpack 4、VuePress 1、Vue 2、Element UI 及其构建插件已移除。CI 覆盖 Linux/Windows 和 Node.js 22/24，执行库测试、类型消费者检查、文档、示例和依赖审核。

## 边界

主入口的传递依赖构成受支持的库。`src-gis`、IK、高精度 CSG 和旧 Three.js 实验源码仍作为研究材料保留，未绑定到新的默认构建或演示。它们的领域算法需独立设计与验证；升级工具链不会把这些草稿自动变成稳定 API。

包版本推进到 0.1.0，反映平面距离、固定顶点结构和包格式的行为变化；npm 包通过独立的发布步骤更新，具体版本与 latest 标签以 npm registry 为准。详细调用迁移见[迁移说明](./migration.md)。
