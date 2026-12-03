# 发布流程

当前计划 **0.1.5**，上一版本 **0.1.4**。

1. 先规划版本并同步包、README、变更与迁移文档。
2. 完成本轮实现和证据，再将清单标为 ready。
3. 运行 `npm run verify` 与 `npm run release:check -- --complete`。
4. 核对 Git 身份，提交推送，CI 成功后发布。
5. 从 npm 官方源实际安装，核对源码标签并保存回执。

每次发布只升一次版本，minor/patch 满 100 进位。授权重试不升版；文档后续记录不改变 npm 标签。

发布后运行 `npm run release:verify`（或显式传入发布源码 SHA），实际安装并校验官方源默认英文 README、双语文件、运行时零依赖和计算示例。
