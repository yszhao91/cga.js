# 依赖与工具升级（0.1.2）

2026-12-02 核对官方 npm registry 和上游发布页。版本规划先于提交和发布；所有改动共用 0.1.2，不因提交或授权重试重复升版。

| 项目 | 本轮处理 | 原因 |
| --- | --- | --- |
| TypeScript | 6.0.3 → 7.0.2 原生编译器 | 核心类型检查和声明生成使用新版编译器 |
| TypeScript JS API | `typescript` 别名指向官方 `@typescript/typescript6@6.0.2` | Vue、声明打包和 AST 工具仍需要 JS 编译器 API |
| Earcut | 移除（原 3.0.2） | 使用项目自有 TypeScript 三角剖分 |
| Clipper JS | 退役 | 裁剪、偏移、清理改用自有 TypeScript 内核 |
| `@types/earcut` | 移除 | 已废弃的类型包，且不再依赖 Earcut |
| `@types/node` | 24.10 → 26.6.11 | 覆盖当前 LTS 类型 |
| Rollup | 4.69.2 → 4.69.3 | 最新补丁 |
| vue-tsc | 新增 3.3.14 | 文档 Vue 组件也纳入类型检查 |
| CI Node.js | 增加 26，主验证环境使用 26 | 同时保留 Node 22、24 兼容性检查 |
| decimal.js / GeographicLib | 10.6.0 / 2.2.0 | 已为当前最新版本 |
| Vite / Vue / Three.js | 8.4.1 / 3.5.46 / 0.187.0 | 已为当前最新版本 |
| Playwright / Prettier / rollup-plugin-dts | 1.65.2 / 3.10.1 / 6.5.1 | 已为当前最新版本 |
| VitePress | 2.0.0-alpha.21 | 当前仓库已用最新 next 版本；没有更新版本可升 |
| Actions checkout / setup-node | 7.0.1 / 7.2.0 | 核对最新补丁并固定到上游提交 SHA |

TypeScript 7 依照 [Microsoft 官方迁移说明](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)使用双包别名：`@typescript/native` 提供 `tsc`，`typescript` 保留兼容的 JS API。它们用途不同，均由 lockfile 固定。

[Node 官方发布计划](https://github.com/nodejs/Release)将 26 列为 Active LTS；27 仍处于 Alpha，不用于发布门禁。构建、ESM/CJS、外部包安装、Vue 文档、浏览器和 GPU 检查共同验证兼容性。
