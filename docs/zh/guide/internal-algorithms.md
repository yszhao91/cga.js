# 内部算法

核心**零运行时依赖**。几何、多边形、高精度、CSG、IK 与测地线均由内部 TypeScript 维护；Three.js 仅作可选显示适配，GPU 使用 GLSL。移植算法保留[来源与许可](https://github.com/yszhao91/cga.js/blob/master/THIRD_PARTY_NOTICES.md)。

## Decimal

```js
import { Decimal } from '@xort/cga';
const previous = { precision: Decimal.precision, rounding: Decimal.rounding };
try {
    Decimal.set({ precision: 50, rounding: Decimal.ROUND_HALF_EVEN });
    console.log(new Decimal(2).sqrt().toString());
} finally { Decimal.set(previous); }
```

- 有符号 BigInt 系数 × 十进制指数，实例不可变，字符串输入保留数字。
- 支持算术、开方、比较、格式化，精度 1–1000 位及九种舍入；默认 20 位、half-up。配置为共享状态，临时修改后应恢复。
- 输入系数最多 20,000 位，标准化指数绝对值最多 1,000,000；`toFixed` 小数位为 0–1000。
- 除零、负数开方、非有限值、十六进制与非法配置抛错；负零归一为 0。
- 实现 HVec3、Robust 和 CSG 所需的有限子集，不兼容 decimal.js 全部 API。类型使用 `DecimalValue` 与内部 `Decimal.isDecimal`；第三方数值可显式转换为字符串。

## 测地线

内部 Karney 移植支持正反解、极区、日期线、对跖点，以及负距离和越过终点的插值。距离忽略高度，要求绕 Z 轴的旋转椭球。

六阶级数面向低扁率椭球；`|f| < 0.02` 的双精度范围见[算法补遗](https://geographiclib.sourceforge.io/geod-addenda.html)。高偏心率不保证相同精度，精确椭圆积分求解器仍属后续能力。

## 多边形内核

带孔剖分使用可见桥与耳切；平面布尔枚举交点、分类边并拼环，偏移生成并整理描边轮廓。输入应满足 [API 限制](./api.md#limits)。

[验证记录与依赖门禁](../maintainers/index.md)独立放在维护文档中。
