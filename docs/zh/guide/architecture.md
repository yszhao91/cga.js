# 架构与路线图

| 层 | 职责 |
| --- | --- |
| `src/math`、`src/struct` | 坐标所有权、数值类型与几何契约 |
| `src/alg` | 查询、多边形、点集、扫掠与网格算法 |
| `src/robust`、`src/csg`、`src/IKanimation`、`src-gis` | 领域算法 |
| `src/three.ts`、`src/shader` | 可选渲染适配与 GPU 文本块 |

计算与渲染分离。[API](./api.md)、[领域](./experimental.md)和[网格](./meshes.md)指南定义数据所有权、单位及边界。

## 后续能力

- 更多矩阵、变换、缓冲属性方法的独立示例。
- 大轮廓与极端尺度的可复现性能/误差基准。
- 自适应谓词、约束 Delaunay、BVH 与增量更新。
- 更多曲线曲面、高偏心率测地线与 GIS 协议。

这些是后续能力，未冒充本轮实现。[覆盖记录](../maintainers/index.md)区分入口与方法级示例。
