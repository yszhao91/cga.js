# 维护

用户指南专注接口与示例，审核、发布回执和生成清单单独保留在维护记录中。

- [发布流程](../guide/releasing.md) · [发布状态](../release-status.md)
- [当前清单](../guide/gaps.md) · [迁移](../guide/migration.md)
- [入口覆盖](../guide/demo-coverage.md) · [方法登记](../guide/method-coverage.md)
- [历史记录](./history.md)

## 检查

`npm run verify` 检查源码、类型、示例、双语文档、图片、浏览器及独立包安装。`algorithms:check` 拒绝外部计算导入；核心构建检查模块图，包验证要求零运行时依赖。

截图来自真实浏览器。修改源码后执行 `npm run docs:screenshots`；`media:check` 核对哈希、尺寸、链接与源码指纹。
