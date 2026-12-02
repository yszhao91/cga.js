# 0.1.2 缺口验收

实现、本地验收、CI、线上部署与官方 npm 重装验证均已完成，回执见[版本状态](../release-status.md)。0.1.1 历史验收保留在[历史记录](./gaps-0.1.1.md)。

| 编号 | 验收内容与证据 | 状态 |
| --- | --- | --- |
| inventory | 旧 VuePress 线上审计、183 个公开入口自动清单 | 已完成 |
| geometry | 15 类几何与 225 个组合；真实输入、三维绘制、最近点和可复制代码 | 已完成 |
| algorithms | 88 个案例覆盖平面/点云/数学/网格/树/高精度/CSG/IK/GIS/GLSL | 已完成 |
| docs | 导航、旧入口、覆盖表、README、迁移与内核说明同步 | 已完成 |
| deployment | Pages 自动部署、版本/源码清单、过期产物拒绝、部署预检 | 已完成；自动部署及线上清单已核验 |
| verification | 逐例运行、改参后的实际像素变化、重置、225 组合、旧链接、移动端、GPU | 本地与线上均通过 |
| upgrades | TypeScript 7、Node 26 CI、类型/构建依赖升级和废弃依赖移除 | 已完成 |
| native-kernels | 自有 TS 三角剖分/裁剪/偏移；1,200 次独立参考面积及解析/边界测试 | 已完成 |

自动证据：`npm run demos:check`、`npm run verify`、`npm run release:check -- --complete`。范围与文件证据保存在 .release/plan.json；算法适用范围和复杂度见[内核说明](./polygon-kernels.md)，不能把公开入口映射当作所有数值情况都已证明正确。

0.1.2 npm 与 latest 已同步，发布账号 xort；v0.1.2 与 npm gitHead 同为 bd3061b9f2451e0bfc49791663b74687565f8086。线上已验证 88 个案例、225 组合及 6 个旧地址；发布后文档更新仍由已验证的 Pages 流水线发布。发布记录保存在 .release/history/0.1.2.json。
