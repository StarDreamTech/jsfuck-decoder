# JSFuck Decoder
用 AST 静态还原经典 JSFuck 表达式，附 Node.js 库、命令行、离线解码页和十篇中文教程和六组浏览器实验。

## 两分钟上手

**[下载离线解码器与教程](https://github.com/StarDreamTech/jsfuck-decoder/releases/latest/download/JSFuck.html)**，直接用浏览器打开。点击「星锁示例」就能看到 AST 解码结果。页面无需登录或联网。

从源码运行需要 Node.js 20 或更新版本。

```sh
git clone https://github.com/StarDreamTech/jsfuck-decoder.git
cd jsfuck-decoder
npm ci
npm run demo
npm run build
```

用浏览器打开 `dist/JSFuck.html` 即可离线使用。样例、解析器和教程都在同一个文件里。页面通过 Worker 在本机处理输入，超过 5 秒会终止任务。点击「星锁示例」，可以看到 5,716 个字符变成一行源码。

```text
console.log('星锁🌟')
```

## 直接当函数用

```js
import { decode, inspect } from './src/index.js'

console.log(decode('(![]+[])[+!![]]')) // a
console.log(inspect('(![]+[])[+!![]]'))
// { kind: 'string', text: 'a', wrapper: null, nodes: 9 }
```

在另一个 Node.js 项目里可以执行 `npm install https://github.com/StarDreamTech/jsfuck-decoder.git#v0.2.0`，然后从 `@stardreamtech/jsfuck-decoder` 导入同名函数。也可以用 `npm install /本地路径/jsfuck-decoder`。项目尚未发布到 npm 注册表。

- `decode(input)` 返回文本。若要区分数字和字符串，请用 `inspect(input)`。
- `inspect(input)` 返回 `kind`、`text`、`wrapper`、`nodes`。`kind: 'source'` 表示识别到源码外壳，`wrapper` 指出 `Function` 或 `eval`。节点数仅计算表达式树。
- JSFuck 0.5 的转义字符串有时也能解释为带外壳的函数体。这时保留两种结果，`text` 是字符串，`literalBody` 是原始函数体。
- 出错时抛出 `DecodeError`，提供 `code` 和可选的 `offset`（从 0 开始）。`ALPHABET`、`SYNTAX`、`UNSUPPORTED`、`LIMIT` 分别表示字符非法、语法错误、规则未覆盖和超过资源上限。输入类型错误会抛出 `TypeError`。

## 从文件或标准输入读取

```sh
node bin/decode.js --json examples/star.txt
printf '%s' '(![]+[])[+!![]]' | node bin/decode.js --json
node bin/decode.js examples/star.txt > recovered.txt
```

直接输出到交互式终端时使用 JSON 字符串转义。重定向到文件时保留原文，不追加换行。给不可信文本做日志记录时优先用 `--json`。解析失败退出码为 1，命令参数错误为 2。

## 第一辑 · 从混淆到编译器

1. [JavaScript 混淆入门，先读懂一张字符串表](docs/01-obfuscation.md) · [博客阅读](https://blog.stardreamfly.com/p/178/)
2. [JSFuck 解码实战，六种符号怎样拼出一个 a](docs/02-jsfuck.md) · [博客阅读](https://blog.stardreamfly.com/p/179/)
3. [JSVMP 入门，写一台只会做减法的虚拟机](docs/03-jsvmp.md) · [博客阅读](https://blog.stardreamfly.com/p/180/)
4. [LLVM IR 入门，为什么 4 减 9 会得到 251](docs/04-llvm.md) · [博客阅读](https://blog.stardreamfly.com/p/181/)

## 第二辑 · 浏览器实验

[下载六个实验](https://github.com/StarDreamTech/jsfuck-decoder/releases/latest/download/browser-lab.zip)，解压后在实验目录执行 `node serve.mjs`。打开 `http://127.0.0.1:4173/` 点击「全部运行」。需要 Node.js 20 或更新版本，无需安装额外依赖。

5. [WebAssembly 入门，把 9 减 4 编译成一个 Wasm 模块](docs/05-wasm.md) · [博客阅读](https://blog.stardreamfly.com/p/182/)
6. [二进制读写，同两个字节为何读出 258 和 513](docs/06-dataview.md) · [博客阅读](https://blog.stardreamfly.com/p/183/)
7. [Web Worker 入门，把一万笔扣次记录交给后台计算](docs/07-worker.md) · [博客阅读](https://blog.stardreamfly.com/p/184/)
8. [MessageChannel 实战，发完消息后数组怎么变空了](docs/08-channel.md) · [博客阅读](https://blog.stardreamfly.com/p/185/)
9. [跨源 iframe 通信，怎样确认回信来自刚打开的窗口](docs/09-iframe.md) · [博客阅读](https://blog.stardreamfly.com/p/186/)
10. [Deflate 压缩实测，为什么 5 个字节压完变成了 13 个](docs/10-deflate.md) · [博客阅读](https://blog.stardreamfly.com/p/187/)

从源码运行时，先 `npm ci`，再 `npm run lab`。页面只依赖本机 4173、4174 端口。详见[运行和修改实验](examples/browser-lab/README.md)。

## 解码边界

[Acorn](https://github.com/acornjs/acorn/tree/master/acorn) 解析一条表达式。解释器按后序遍历，只处理受支持的数组、一元加号、逻辑非、加法、下标和调用。函数、构造器和特殊对象用数据记录表示。不会把输入交给运行时求值，也不根据输入的属性名访问宿主对象。

- 支持 [JSFuck](https://github.com/aemkei/jsfuck) 0.4 与 0.5 的常见写法。不同引擎的原生函数文本、日期和全局对象表示可能不同。仅为经典编码器建模了它们使用的字符位置。自定义变种或环境相关表达式可能报错或与实际运行结果不同。
- 只接受 `[]()!+` 和空格、制表符、回车、换行。输入最多 1,000,000 字符，括号深度 150，遍历最多 450,000 个表达式节点。单个字符串至多 262,144 个 UTF-16 单元，数组至多 8,192 项，另有累计工作量限制。解析器可能提前拒绝过深的表达式。
- 只还原一层，结果可能仍是混淆代码，切勿直接运行。编码器已舍弃的内容无法复原。服务端接收不可信大文件时，建议在独立进程中设置内存和时间上限。

## 验证

`npm test` 在禁用字符串动态代码生成的条件下测试解码器与 CLI，同时运行教程中受版本控制的示例。安装 Clang 可启用 C 和 IR 对照测试。样本来源和生成参数见 [测试说明](test/fixtures/README.md)。

## 许可

本项目采用 [MIT 许可证](LICENSE)。离线文件附带 Acorn 的版权与许可声明，测试使用的上游 JSFuck 编码器保留其原有许可。
