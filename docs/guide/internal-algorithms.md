# 内部 TypeScript 算法与零运行时依赖

0.1.3 移除 `decimal.js` 和 `geographiclib-geodesic`。主包的几何、剖分、布尔、网格、CSG、IK、GIS 数学与数值运算由仓库内 TypeScript 实现，核心安装不拉取任何其他运行时包。

## 内核分工

| 能力 | 内部实现 | 外部算法库 |
| --- | --- | --- |
| 十进制数、向量与高精度平面/CSG | `src/math/Decimal.ts`，BigInt 系数 × 十进制指数 | 无 |
| 椭球测地线正解、反解与插值 | `src-gis/math/geodesic`，Karney 六阶级数与有界 Newton 求解 | 无 |
| 带孔三角剖分 | `src/alg/ear-triangulation.ts`，可见桥、耳切与输入检查 | 无 |
| 平面布尔与偏移 | `src/alg/polygon-kernel.ts`，交点/边分类/拓扑与偏移 | 无 |
| Delaunay / Voronoi | 内部 TS Delaunator 移植与对偶图 | 无 |
| 距离、曲线、凸包、空间结构、IK、网格 | `src` 内部各模块 | 无 |

Karney 和 Delaunator 是保留来源的算法移植，并非宣称原创。许可证见 [THIRD_PARTY_NOTICES](https://github.com/yszhao91/cga.js/blob/master/THIRD_PARTY_NOTICES.md)。

## Decimal 契约与迁移

从 `@xort/cga` 导入 `Decimal`、`DecimalValue` 和 `DecimalConfig`。HVec3 分量和 Robust/CSG 都使用同一数值类型。

- 构造器保留输入数字；用字符串传入长小数，不能先转换为 number。实例不可变，算术返回新值。
- 支持 add/sub/mul/div/sqrt、别名、比较、绝对值、符号判断、字符串/JSON/number 和 toFixed。
- 运算默认 20 位有效数字、ROUND_HALF_UP。`Decimal.set({ precision: 50, rounding: Decimal.ROUND_HALF_EVEN })` 支持 1–1000 位及九种舍入模式；这是共享配置，临时改变后必须恢复。
- 输入系数最多 20,000 位，内部标准化十进制指数绝对值不超过 1,000,000；超界报 RangeError。toFixed 允许 0–1000 位小数。
- 仅支持有限十进制子集；除零、负数开方、NaN/Infinity、十六进制、非法配置明确报错。负零统一为 0。
- 不实现 decimal.js 的三角函数、clone 或完整配置选项；第三方全局 Decimal.set 不再影响 CGA。旧 Decimal 值可显式传入 .toString()，类型判断改用内部 Decimal.isDecimal。
- number 转换仍受 IEEE 754 的精度与范围限制；高精度向量不会把普通浮点几何查询自动变为精确谓词。

[可运行精度投影](./playground.html#precision-projection)同时展示内部 Decimal 的 0.1+0.2、1/7、sqrt(2) 和高精度投影。

## 测地线范围

内部 TS 移植保留 Karney 的正反解、极区、日期变更线、对跖/近对跖点，以及负距离和越过终点的插值。纬经度输入为弧度，距离为椭球单位（WGS84 为米），距离忽略高度。要求绕 Z 轴的旋转椭球。

六阶级数针对地球这类低扁率椭球；`|f| < 0.02` 的双精度范围与 Newton 修正依据 [Karney 官方补遗](https://geographiclib.sourceforge.io/geod-addenda.html)。高偏心率仍可计算，但不保证同等精度；任意偏心率的精确椭圆积分求解器属于后续能力。不能使用球面回退或不收敛的简化解法代替对跖能力。

## 验证与门禁

- 固定回归包含 20 组公开 Karney 参考向量、球面独立中心角公式、极区、对跖点、扁/长旋转椭球和端点/互易检查。
- 十进制测试包含长串精确抵消、九种舍入、除法余数、整数 Newton 开方、1000 位与指数范围。
- 移除外部包前进行了 32,400 次十进制运算及各 4,000 组测地线正反解对照；记录在 `.release/internal-kernel-audit.json`。这说明移植/替换对照通过，不是穷尽正确性证明；最终回归不需要安装参考包。
- `npm run algorithms:check` 拒绝运行时依赖、外部导入/重导出、计算式加载、逸出源码目录和旧 JS/WASM 内核；Three 导入限制在明确的显示适配器文件。
- 核心 Vite/Rollup 构建检查实际模块图，防止间接引入外部包；`package:check` 实际安装 tarball，断言依赖树中只有 CGA 本身。

编译器、打包器、Vue/VitePress 和 Playwright 是开发工具。Three.js 是可选显示宿主，负责相机、材质、显示拾取与交互；核心计算不依赖它。GPU 着色器使用所需 GLSL，并保留噪声源码声明。
