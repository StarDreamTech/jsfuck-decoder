# JavaScript 混淆入门，先读懂一张字符串表

一张游乐卡还能玩 9 次，刚才用了 4 次，屏幕该显示几次？读完下面三种写法，你就能分清压缩、字符串表和控制流平坦化各改了什么。

## 先把结果写下来

准备好 [Node.js](https://nodejs.org/zh-cn)，把这一篇的两个 JavaScript 代码块依次存进 `card.mjs`，用 `node card.mjs` 运行。第一段就是我们要保留的行为。

```js
function remaining(card) {
  return card.total - card.used
}
const card = { total: 9, used: 4 }
console.log(remaining(card))
```

**压缩**通常关注文件体积，**混淆**关注读者能否轻易理解程序。两者有时会用到相同的手段。比如压缩工具可能把函数写成 `function remaining(t){return t.total-t.used}`。改短局部变量、去掉空格能减少体积。读者仍然能一眼看出它在做减法。

## 看看哪里开始难读

下面这段是手写的教学样例。先别看输出，用笔从 `state = 2` 开始走一遍。

```js
function read(c) {
  const keys = ['used', 'total']
  let state = 2, value
  for (;;) {
    switch (state) {
      case 0: return value
      case 1: value -= c[keys[0]]; state = 0; break
      case 2: value = c[keys[1]]; state = 1; break
    }
  }
}
console.log(read(card))
console.log(read({ total: 4, used: 9 }))
```

| 执行顺序 | 读到的表达式 | 此时的值 |
| --- | --- | --- |
| 2 | `c[keys[1]]` 即 `c.total` | 9 |
| 1 | 减去 `c[keys[0]]` 即 `c.used` | 5 |
| 0 | 返回 `value` | 5 |

`keys` 是**字符串表**。它把名字放到一处，让使用处只剩索引。把表中的两项调换，结果也会反过来。

`state` 把原本顺着读的代码拆成几块，每次回到 `switch` 决定下一步。这就是**控制流平坦化**的一种简化写法。这里写在最前面的 `case 0` 反而最后执行。实际构建工具会把两项变换分开配置，见 [javascript-obfuscator 选项](https://github.com/javascript-obfuscator/javascript-obfuscator#javascript-obfuscator-options)。

## 只测 9 和 4 还不够

整份脚本依次打印 `5`、`5`、`-5`。最后一行故意让已用次数超过总次数，能发现有人把减法换成了绝对值。再试试总次数和已用次数相等，应该得到 `0`。

混淆的目标是提高阅读成本，代码运行时仍要拿到字段名。如果把 API 密钥放进字符串表，密钥也会随这张表发给浏览器。给自己的项目做构建对照时，先用同一组输入跑原版和处理版，再量体积、启动时间，最后决定哪些模块值得处理。

下一篇只盯住一个字母。去掉所有字母之后，JavaScript 还能写出 `a` 吗？
