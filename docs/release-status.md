# 版本状态

已发布 **[@xort/cga@0.1.3](https://www.npmjs.com/package/@xort/cga/v/0.1.3)**，官方 registry 的 latest 为 **0.1.3**。发布账号：**xort**；Git 提交作者：**yszhao91**。

## 代码与 npm 对应

- [v0.1.3 标签](https://github.com/yszhao91/cga.js/tree/v0.1.3)与 npm gitHead 均为 `a5b630d3f32c3fb39975272f9697826bf7ea5bd8`。
- npm tarball SHA-1：`364f68b571318f3821b8f3f74c6208709976edc6`。
- 已从官方源全新安装，确认依赖树只有 CGA 本身，**核心零运行时依赖**；ESM/CJS、内部 Decimal、对跖测地线、剖分/裁剪、Frustum、分类、CSG/IK/GIS 和 shaders 均通过验证。
- 独立打包测试另外验证类型声明、可选 Three.js 显示适配和主包无强制 peer 依赖。

## 文档、演示与修复

- README 提供 6 个可执行 Node.js 示例、浏览器集成、真实图片、算法导航、精度和边界。
- 14 组场景、28 张真实截图，包含画布与完整控件/结果；参数、尺寸、SHA-256 和源码指纹保存在 `.release/screenshots.json`。
- 94 个交互案例映射 184 个公开入口，全部 225 个几何组合。线上逐例运行、修改参数和画布变化检查通过；14 张预览均可解码，28 张图片 SHA-256 与本地清单一致，6 个旧路由和移动端布局全部通过，页面无 JavaScript 错误。
- 修复斜向开放线方端盖、微小尺度三角剖分和自接触轮廓校验；分享链接保存经过校验的场景参数。
- 内部 BigInt Decimal 与 Karney TS 测地线替代两个外部算法包；源码导入、实际核心构建图及真实安装检查共同阻止外部算法依赖。

## 验证与站点

- [源码 CI](https://github.com/yszhao91/cga.js/actions/runs/46900010464)：Linux/Windows、Node 22/24/26 和 Chromium 全部通过。
- [自动部署](https://github.com/yszhao91/cga.js/actions/runs/46900617923)及 [Pages 构建](https://github.com/yszhao91/cga.js/actions/runs/46900709558)成功。
- 93 项测试；20 组测地线参考向量和球面独立解析校验；高精度舍入/开方/CSG 回归。移除依赖前另通过 32,400 次十进制运算和各 4,000 组测地线正反解对照。
- [标签 CI](https://github.com/yszhao91/cga.js/actions/runs/46900657661)通过。
- npm audit：0 个漏洞。构建产物与源码同步，版本及文档门禁通过。
- [部署清单](https://yszhao91.github.io/cga.js/deployment.json)提供当前站点版本、源码提交和覆盖数量。发布记录提交会更新文档源码 SHA，不改变 npm 发布标签与 gitHead。

## 尚需推进的能力

92 个类共登记 897 个自身公有方法；72 项标注独立示例，110 项映射共享查询，715 项没有单独登记。后者包含数据、集合与生命周期方法，不能视为缺失实现数。

方法级演示、极端数值/性能基准、更强谓词、约束 Delaunay、BVH、曲线曲面与 GIS 协议仍有扩展空间；高偏心率测地线的精确椭圆积分求解器尚未实现。[复审与路线图](./guide/review-0.1.3.md)明确区分这些后续能力和本轮完成项。

[真实图册](./guide/gallery.md) · [内部算法](./guide/internal-algorithms.md) · [0.1.3 迁移](./guide/migration-0.1.3.md) · [验收](./guide/gaps.md) · [版本规则](./guide/releasing.md)
