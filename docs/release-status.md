# 版本状态

已发布 **[@xort/cga@0.1.2](https://www.npmjs.com/package/@xort/cga/v/0.1.2)**，官方 registry 的 latest 为 **0.1.2**。发布账号：**xort**；Git 提交作者：**yszhao91**。

## 代码与 npm 对应

- [v0.1.2 标签](https://github.com/yszhao91/cga.js/tree/v0.1.2)与 npm gitHead 均为 `bd3061b9f2451e0bfc49791663b74687565f8086`。
- npm tarball SHA-1：`7270924fba7a8c5e8791025c66158ad746c48154`。
- 从官方源全新安装后，ESM/CJS、自有带孔剖分和多边形裁剪、Frustum、分类、CSG/IK/GIS、高精度和 shaders 冒烟验证通过。
- 独立打包测试另外验证类型声明、可选 Three.js 适配和主包无 Three.js 强制依赖。

## 验证与站点

- [源码 CI](https://github.com/yszhao91/cga.js/actions/runs/46888574666)：Linux/Windows、Node 22/24/26 和 Chromium 全部通过。
- [自动部署](https://github.com/yszhao91/cga.js/actions/runs/46889090935)：推送 Pages、显式请求构建并等待成功。
- 80 项测试；1,200 组独立参考裁剪面积；88 个交互案例映射 183 个公开入口；全部 225 个几何组合。
- [线上示例库](https://yszhao91.github.io/cga.js/guide/playground.html)已逐例运行、修改参数、检查画布变化；旧距离、点和三角剖分地址共 6 个均可访问。
- [部署清单](https://yszhao91.github.io/cga.js/deployment.json)提供当前站点的版本、源码提交和覆盖数量。后续文档记录提交会更新清单中的文档源码 SHA，不改变 npm 发布标签。
- npm audit：0 个漏洞。构建产物与源码同步，版本及文档门禁通过。

[0.1.2 迁移](./guide/migration-0.1.2.md) · [缺口验收](./guide/gaps.md) · [版本规则](./guide/releasing.md) · [示例覆盖](./guide/demo-coverage.md)

## 下一轮计划

0.1.3 已规划：README、真实截图、演示丰富与缺口复审。当前已发布版本仍为 0.1.2，实际发布完成后更新回执。
