# 自有 TypeScript 多边形内核（0.1.3）

`triangulation`、`clipPolygons`、`offsetPaths`、`cleanPolygon` 和 `simplifyPolygon` 全部由本项目 TypeScript 源码实现。0.1.2 移除 Earcut npm 依赖，旧 Clipper JavaScript 文件退出构建。公开函数名、三维坐标和结果格式保持兼容。

## 三角剖分

[操作带孔和倾斜平面示例](./playground.html#triangulation)。实现位于 `src/alg/ear-triangulation.ts`：将三维平面投影到局部二维坐标，按可见性为孔洞建立桥，使用耳切法输出原始顶点索引。索引引用 `[...boundary, ...holes.flat()]`，不会插入额外顶点或修改输入。

支持凹外边界、多孔、反向绕序、重复闭合顶点和共线边界点。外边界须简单，孔洞须互不相交并严格位于外边界内；触碰、相交或自交输入应先整理轮廓。无法形成有效剖分时明确抛出 `RangeError`。内核偏重清晰、可维护和验证，复杂度最坏为 O(n³)，不承诺大型 GIS 轮廓的实时速度。

## 多边形布尔

[交集](./playground.html#polygon-intersection) · [并集](./playground.html#polygon-union) · [差集](./playground.html#polygon-difference) · [异或](./playground.html#polygon-xor)。

实现位于 `src/alg/polygon-kernel.ts`：求所有边交点（包括共线重叠），拆分为平面线段安排，再根据两侧填充状态提取有向边界。轮廓采用偶奇填充，支持孔洞、多轮廓和自交整理。交点阶段为 O(E²)，分类阶段还需扫描原始边；适用于中小型轮廓。输出外边界和孔洞绕序相反。

输入必须共面，统一法线必须非零；默认在局部投影坐标按 `scale=1e6` 量化，即约 1e-6 模型单位。交点计算使用双精度，输出还原前重新量化；小于量化精度的特征可能合并。默认坐标范围和 `scale` 校验保持原接口约定。需要不同精度时显式指定 scale；不能将该内核视作任意精度布尔运算。

## 偏移与清理

[偏移示例](./playground.html#offset-miter) · [开放折线](./playground.html#polyline-offset) · [去噪](./playground.html#polygon-clean) · [自交整理](./playground.html#polygon-simplify)。

封闭填充轮廓正偏移膨胀、负偏移收缩，孔洞方向按嵌套关系自动处理。支持尖角（受 miterLimit 限制）、方角和圆角；开放折线支持平、方、圆端盖。圆弧细分角度不超过 7.5°，与旧 Clipper 的顶点数量可能不同。`offsetPaths` 返回全部轮廓，可能为空或分裂；仅能返回单轮廓的旧便捷入口遇到多轮廓会明确报错。

内核验证包含 1,200 个独立参考面积（仅保存旧内核计算的数值，不包含第三方实现），并包含解析面积、随机矩形、多个孔洞、反绕序、闭合重复点、共边、自交、倾斜投影、收缩消失和端盖案例。测试入口为 `tests/native-kernels.test.cjs`，浏览器额外检查参数变化和真实绘制。

0.1.3 补充尺度归一化，修复微小模型单位剖分，并在修改端点前缓存方端盖两端方向。自接触的非相邻重复顶点明确拒绝；[本轮反例和验证](./review-0.1.3.md)包含修复前后的数值。
