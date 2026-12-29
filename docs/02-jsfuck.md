# JSFuck 解码实战，六种符号怎样拼出一个 a

`(![]+[])[+!![]]` 只有 15 个符号，却能表示字母 `a`。先手算一次，再用 AST 解码器核对。

## 从两边往中间读

[JSFuck](https://jsfuck.com/) 把可用字符限制在 `[ ] ( ) ! +`。这里我们只需要弄清两件事，方括号左边有什么，括号里是几。

| 子表达式 | 值 | 原因 |
| --- | --- | --- |
| `![]` | `false` | 空数组是对象，转为布尔值时为真，取反变成假 |
| `![]+[]` | 字符串 `"false"` | 空数组在这里转成空字符串，触发拼接 |
| `!![]` | `true` | 连续两次取反 |
| `+!![]` | 数字 `1` | 一元加号把真转成数字 |

字符串下标从 0 开始，`"false"[1]` 正好是 `a`。想拿到 `f`，把最后一对方括号里的 `+!![]` 换成 `+[]` 就行。转换细节可查 [ECMAScript 的类型转换规则](https://tc39.es/ecma262/multipage/abstract-operations.html#sec-type-conversion)。

## 让解析器分清三个加号

同样写作 `+`，左边的加号连接两个值，右边的加号只有一个操作数。[Acorn](https://github.com/acornjs/acorn/tree/master/acorn) 能把括号和优先级整理成抽象语法树，简称 AST。这棵树有 9 个表达式节点。

```text
取下标   MemberExpression
├─ 左值  BinaryExpression (+)
│  ├─ UnaryExpression (!) → []
│  └─ []
└─ 下标  UnaryExpression (+)
   └─ UnaryExpression (!)
      └─ UnaryExpression (!) → []
```

解析器只告诉我们结构。解码器从叶子往上算，每个节点只做许可清单内的操作。遇到编码器用来执行源码的外壳，就把源码当文本交出来。不能识别的调用直接报错。

## 跑一次真实样本

想直接看结果，可以[下载单文件解码器](https://github.com/StarDreamTech/jsfuck-decoder/releases/latest/download/JSFuck.html)，用浏览器打开，点击「星锁示例」。切回「字母 a」，把下标换成 `+[]`，再点「静态解码」，看看能否得到 `f`。

想跟着写代码，先装好 Git 和 Node.js 20 或更新版本，再取到[配套源码](https://github.com/StarDreamTech/jsfuck-decoder)。

```sh
git clone https://github.com/StarDreamTech/jsfuck-decoder.git
cd jsfuck-decoder
npm ci
npm run demo
```

在项目根目录把下面的代码存成 `try.mjs`，运行 `node --disallow-code-generation-from-strings try.mjs`。这个选项让 Node 禁用从字符串动态生成代码。

```js
import { readFileSync } from 'node:fs'
import { decode, inspect } from './src/index.js'

console.log(decode('(![]+[])[+!![]]'))
const input = readFileSync('examples/star.txt', 'utf8').trim()
const result = inspect(input)
console.log(input.length, result.nodes, result.kind)
console.log(result.text)
```

输出如下。

```text
a
5716 3653 source
console.log('星锁🌟')
```

注意最后一行，连 `console.log` 都保留下来了。若真的运行了那行源码，控制台只会出现星锁和星星。离线页的「星锁示例」用的就是这份 [JSFuck 0.5 编码器](https://github.com/aemkei/jsfuck/blob/6f8fdf31f18a4f2df3bf2576f313b3abeca4c89d/jsfuck.js) 生成的样本。

要看解码器具体在哪一步拿到了 `a`，可以打开 [src/index.js](https://github.com/StarDreamTech/jsfuck-decoder/blob/main/src/index.js) 看 `inspect`。它用工作栈记下稍后要算的父节点，先处理两个子节点。等左边得到 `"false"`、右边得到 `1`，再由 [src/model.js](https://github.com/StarDreamTech/jsfuck-decoder/blob/main/src/model.js) 里的 `read` 取下标。换成不支持的调用，比如 `[]()`，会得到 `UNSUPPORTED`。

## 同一段编码，能有两个答案吗

把单个汉字「星」交给 0.5 编码器，再把 `return"\u661f"` 作为函数体交给它并启用执行外壳。我们逐字符比较，两次结果相同。原因是编码器自己也借用了返回字符串的函数来表示这个汉字。在离线页点击「中文和转义」，展开结果下方的原始函数体，就能看到这个过程。库的 `inspect` 同时保留了 `text` 和 `literalBody`。

我们用 npm 版 `jsfuck@0.4.0` 做对照，`a` 和 `b` 之间加一个换行，编码结果与 `ab` 相同。两个输入对应同一份结果，解码器就无从判断原来有没有换行。使用时保留原始样本，别把还原出来的代码直接交给 `eval`。
