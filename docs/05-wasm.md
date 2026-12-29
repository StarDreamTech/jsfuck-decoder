# WebAssembly 入门，把 9 减 4 编译成一个 Wasm 模块

游乐卡还剩 9 次，用掉 4 次，网页要显示 5。就这一步减法，能不能让 JavaScript 把两个数交给 WebAssembly，再拿回结果？

可以。先看成品。下载[六个浏览器实验](https://github.com/StarDreamTech/jsfuck-decoder/releases/latest/download/browser-lab.zip)，解压后在目录里用 Node.js 20 或更新版本运行 `node serve.mjs`，打开终端给出的本机地址，点第 05 个实验。你会看到两行结果，`5` 和 `-5`。

## 先写一份能读懂的模块

WebAssembly，简称 Wasm，有二进制格式，也有方便人读写的[文本格式 WAT](https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Understanding_the_text_format)。在包里的 `card.wat`，减法函数只有几行。

```wat
(module
  (func (export "left") (param $total i32) (param $used i32) (result i32)
    local.get $total
    local.get $used
    i32.sub))
```

`export` 把函数名 `left` 暴露给外面。两个参数和结果都是 32 位整数。两条 `local.get` 把参数值依次放到操作数栈上，`i32.sub` 取出两项做减法。

| 执行到这里 | 栈里有什么，右边是栈顶 |
| --- | --- |
| `local.get $total` | `[9]` |
| `local.get $used` | `[9, 4]` |
| `i32.sub` | `[5]` |

回想[栈式虚拟机那一篇](https://blog.stardreamfly.com/p/180/)，先弹出的 4 是减数。这里也一样。

## 谁把文本变成二进制

实验包里已经放好了 `card.wasm`。想自己编译一次，可以安装 [WABT](https://github.com/WebAssembly/wabt)，在 `card.wat` 所在目录运行下面两条命令。

```sh
wat2wasm card.wat -o card.wasm
wasm2wat card.wasm
```

第一条生成二进制，第二条把它转回可读文本。参数名可能变成编号，函数照样能算出 5。你也可以在[配套仓库](https://github.com/StarDreamTech/jsfuck-decoder)执行 `npm ci` 和 `npm run lab`，构建脚本会调用 WABT 完成编译。

## 从页面调用它

在实验页所在目录运行下面这段代码。这里使用模块脚本，所以能直接写 `await`。

```js
const response = await fetch('./card.wasm')
if (!response.ok) throw Error('找不到 card.wasm')
const bytes = await response.arrayBuffer()
const { instance } = await WebAssembly.instantiate(bytes)
const left = instance.exports.left
console.log(left(9, 4))
console.log(left(4, 9))
```

[实例化](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiate_static)得到可以调用的实例。反复扣次时，保存 `left`，无需每算一次就重新下载模块。

## 为什么这里没有得到 251

[LLVM IR 那篇](https://blog.stardreamfly.com/p/181/)把结果交给 8 位无符号返回值，所以 `4 - 9` 变成了 `251`。这次函数返回 `i32`，JavaScript 拿到的是 `-5`。试试在调用处加一层 `Uint8Array.of(left(4, 9))[0]`，又会看到 `251`。

这道小题适合观察调用边界。要判断 Wasm 有没有性能收益，还得把加载、实例化、数据搬运和多次计算的时间分开量。
