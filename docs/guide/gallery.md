---
title: 演示图册
aside: false
---
# 演示图册

下面的图片均由本项目当前文档构建，在真实浏览器中运行算法后截取。点击“操作同一场景”可加载截图对应的参数；“完整截图”包含输入控件、图例和结果。

<DemoGallery />

## 复现截图

```sh
npm ci
npx playwright install chromium
npm run docs:screenshots
```

Windows 也可使用已安装的 Edge。截图清单保存在 `.release/screenshots.json`，登记案例、参数、尺寸和内容哈希。`npm run media:check` 校验文件和源代码指纹；截图不在每次验证时重新生成，避免不同 GPU 与字体栅格化造成无意义的二进制变化。

[全部可操作案例](./playground.md) · [覆盖清单](./demo-coverage.md) · [本轮复审与剩余能力](./review-0.1.3.md)
