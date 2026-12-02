# cga.js 工作约定

- 修改前阅读 `.release/plan.json`、`docs/guide/gaps.md` 和发布指南。
- 每轮发布先规划版本并更新相关文档，再实现、测试，最后提交、推送、发布。
- 版本按 `major.minor.patch` 逐次加一；minor/patch 范围 0–99，满 100 向前进位。本轮 0.1.1 已发布，下一次发布先规划 0.1.2；不能在每次提交或授权重试时重复升版。
- 包版本、lockfile、README、CHANGELOG、迁移说明和缺口清单必须在提交前一致。历史版本文档保留原版本号。
- 所有实验模块包含在本轮缺口范围中。空方法、伪实现、未验证功能不得标为完成。
- 缺口全部完成并标为 ready 后，运行 `npm run verify`、`npm run release:check -- --complete`，通过后才允许提交推送与发布。
- 提交前核对本仓库身份为 `yszhao91 <18748498+yszhao91@users.noreply.github.com>`；不得沿用其他人的全局身份，也不得改动全局 Git 配置。
- 构建产物与源码一起更新。不得将密码、Token、恢复码或本地 `.npmrc` 提交入库。
- 发布成功后从官方 npm 源实际安装验证，并将版本标签与对应源码提交关联。
