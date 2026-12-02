# 版本与发布管理

本轮计划 **0.1.3**，前一已发布版本为 **0.1.2**。先同步版本和文档，再完成演示、验证、代码推送、站点部署和包发布。

## 版本规则

每次发布将末位加 1，minor 和 patch 满 100 向前进位：

| 当前版本 | 下一发布版本 |
| --- | --- |
| 0.1.0 | 0.1.1 |
| 0.1.98 | 0.1.99 |
| 0.1.99 | 0.2.0 |
| 0.99.99 | 1.0.0 |

版本号以发布为单位规划，不能每次 commit 都升版。发布失败、授权重试或同一轮修复不再加号；npm 已接受的版本不得重复上传。

## 提交前

1. 先维护 `.release/plan.json` 的范围、前一版本、计划版本与缺口状态。
2. 提前同步 package.json、lockfile、README、CHANGELOG、迁移说明、API 文档、版本状态和缺口清单。历史版本记录保留。
3. 完成实现和测试后，逐项附上证据，再把缺口状态改为 done。
4. 全部缺口完成后将计划状态改为 ready，确认算法由内部 TS 实现、核心零运行时依赖，运行 `npm run algorithms:check` 和 `npm run verify` 与 `npm run release:check -- --complete`。
5. 检查作者身份与代码差异，提交源码、文档和构建产物，再推送并等待 CI。

## 发布与核验

发布使用有写权限的 npm 账号和 npm 要求的 2FA。`prepublishOnly` 强制检查版本规划与完整验证。

官方 registry 可查询新版本及 latest 后，实际安装并验证 ESM/CJS、声明与关键算法；随后标记对应 Git tag。Git 推送、npm 发布和镜像同步是不同步骤，必须分别核验。

## 文档部署与验证

源代码 master 的 CI 成功后，Deploy documentation 流水线在 Node 26 构建站点，并更新既有 gh-pages 分支。部署脚本拒绝源码 SHA 与产物或远端 master 不一致的过期构建；GitHub Pages 继续使用当前 gh-pages 来源。`npm run docs:deploy` 只检查产物，追加 `-- --push` 才推送。

每个站点产物提供 `/cga.js/deployment.json`，记录包版本、源码 SHA、案例及覆盖数量。提交后重建站点以写入新 SHA，上线后实际打开 guide、playground、旧距离页面和旧三角剖分地址，核对清单并跑浏览器回归；不能用本地构建成功代替线上核验。

自动部署遇到已过期的 CI 源码时正常跳过；本地手动部署仍拒绝过期产物。工作流推送 gh-pages 后使用 Pages write 权限显式请求并等待 Pages 构建，避免 GITHUB_TOKEN 推送不触发站点重建的问题。依据 [GitHub Token 说明](https://docs.github.com/en/actions/concepts/security/github_token)与[Pages 构建 API](https://docs.github.com/en/rest/pages/pages#request-a-github-pages-build)。
