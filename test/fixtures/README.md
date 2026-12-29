# 样本来源

0.4 样例由 npm 开发依赖 `jsfuck@0.4.0` 在测试时从固定文本生成。这里的静态文件由 [aemkei/jsfuck 0.5.0](https://github.com/aemkei/jsfuck/blob/6f8fdf31f18a4f2df3bf2576f313b3abeca4c89d/jsfuck.js) 的 `JSFuck.encode(text, wrapWithEval, runInParentScope)` 生成，末尾加一个换行。下表用 JS 字符串表示输入。

| 文件 | text | wrapWithEval | runInParentScope |
| --- | --- | --- | --- |
| `../../examples/star.txt` | `"console.log('星锁🌟')"` | true | false |
| `one.txt` | `"JS星"` | false | false |
| `star-char.txt` | `"星"` | false | false |
| `escaped.txt` | `'星梦🌟\n"\\\t\u0000'` | false | false |
| `parent.txt` | `'globalThis.__jsfuckSentinel = 42'` | true | true |
| `printable.txt` | ASCII 32 到 126 依次拼接 | false | false |

`star-char.txt` 也等于用 `'return"\\u661f"'`、`true`、`false` 生成的结果。测试只把这些文件作为文本交给解码器。
