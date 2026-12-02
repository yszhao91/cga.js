# 迁移到 0.1.3

从 0.1.2 升至 0.1.3，包子路径保持兼容。高精度数值改用内部 Decimal；依赖第三方 Decimal 类型或全局配置的调用方需要调整，详见[内部内核说明](./internal-algorithms.md)。

- 移除 decimal.js 与 geographiclib-geodesic，使用严格类型检查的内部 TypeScript 高精度与椭球测地线内核；为精度、对跖点和零外部算法依赖增加验收。

- 两点开放线段的方端盖面积修正；两端各延伸一个半宽，不再因共享端点对象而把第二端过度延伸。
- 三角剖分在局部投影归一化后判断方向；微小模型不再因固定绝对阈值返回空三角形。输出索引仍引用原始顶点，输入不被改动。
- 非相邻顶点重复的自接触轮廓现在明确抛出 RangeError；此类输入不属于简单多边形，应先整理轮廓。
- 演示增加 6 个边界场景，合计 94 个。链接可携带受校验的参数，旧的 #case-id 链接继续工作。归一化尺度案例明确保留不变量。
- 筛选会切换到匹配场景；无匹配结果提供清空入口。切换几何类型会重新取景，数值编辑保留当前视角。
- README、14 组/28 张真实截图、截图复现命令与方法级登记补齐。方法级“未单独登记”不表示未实现或未测试。

[本轮复审](./review-0.1.3.md) · [真实图册](./gallery.md) · [方法级登记](./method-coverage.md) · [发布状态](../release-status.md)

不再从 decimal.js 导入类型或更改其全局配置。改为 `import { Decimal, type DecimalValue } from '@xort/cga'`；HVec3/CSG 的字符串和 number 输入保持，旧 Decimal 对象可显式传 `.toString()`，需要类型判断时使用内部 `Decimal.isDecimal`。内部实现拒绝 NaN、Infinity、十六进制和超范围值，不实现第三方 Decimal 的完整 API。历史 `src/csg/csg.js` 源码入口改为 `csg.ts`；发行包正式入口仍为 `@xort/cga/three`。
