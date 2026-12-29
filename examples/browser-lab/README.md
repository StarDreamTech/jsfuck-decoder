# 游乐卡实验室

用六组小实验学习浏览器如何计算、传递和压缩数据。配套文章从 [WebAssembly 入门](https://blog.stardreamfly.com/p/182/) 开始。

- 下载 [browser-lab.zip](https://github.com/StarDreamTech/jsfuck-decoder/releases/latest/download/browser-lab.zip) 后解压，进入含 `serve.mjs` 的文件夹，执行 `node serve.mjs`。需要 Node.js 20 或更新版本，压缩包无需安装依赖。
- 使用源码时，从仓库根目录执行 `npm ci` 和 `npm run lab`。生成后的实验在 `dist/browser-lab`。重新构建会覆盖这个目录下同名的实验文件。
- 打开 `http://127.0.0.1:4173/`，点击「全部运行」。测试结束后在终端按 Ctrl+C。服务只监听本机回环地址。4174 端口只提供第 09 篇用到的子页面。
- 实验文件名和编号一致。修改解压目录中的 `05.js` 到 `10.js`，刷新后即可重试。第 05 篇修改 `card.wat` 后还需用 WABT 重新生成 `card.wasm`。第 07 篇配套线程为 `sum-worker.js`，第 09 篇配套子页脚本为 `card.js`。
- 试着把 `card.js` 回复的 `card:ready` 改为 `card:busy`。保存、刷新页面再单独运行 09，三秒后应显示等待超时。改回原文再试。
- 压缩结果随运行环境可能不同，最后一项检查原始字节数和文本还原结果。示例使用合成数据，不收集交互记录。
