---
name: jsfuck-decoder
description: 维护静态 JSFuck 解码器、中文教程和离线页面。
---

- `src/index.js` 使用 Acorn 解析单条表达式，`src/model.js` 只解释许可清单内的值。任何输入、外壳、还原结果都不能执行。新增模型规则时同时添加反例和资源限制测试。
- `npm ci` 后执行 `npm test`、`npm run demo`、`npm run build`。安装 Clang 后可测试教程中的 C 编译结果。`test/guides.test.js` 仅运行受版本控制的教程清单，文档改动也需按源码审查。
- `docs/` 中按编号排序的四篇 Markdown 是阅读页正文来源。新文章需同步更新 `scripts/build.js` 的短标题和 README。
- `dist/JSFuck.html` 是本地生成的单文件，包含 Acorn、Worker、样本和教程。手工验证内置示例、非法输入、窄屏阅读与示例切换。不要把用户待解码的文本写进样本、日志或提交。
- 星梦技术博客四篇文章的编号按教程顺序为 178 至 181，正文使用与本仓库一致的代码示例。公开链接以 README 为准。博客封面和设计说明在 `docs/media/`。更新教程时分别核对仓库、离线包和博客的文本，不要在仓库保存账号凭证或发布会话。
- 仓库按 MIT 开源。`package.json` 中的 `private` 用于防止误发 npm，GitHub 版本提供单文件 `JSFuck.html`。更换标签时同步检查 README 的安装示例。
