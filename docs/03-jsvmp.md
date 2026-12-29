# JSVMP 入门，写一台只会做减法的虚拟机

游乐卡还剩 9 次，今天用掉 4 次。这次源码里只有六个数字，`[1, 9, 1, 4, 2, 0]`。要看懂它，先得知道谁来读这些数。

JSVMP 通常指 JavaScript 虚拟化保护。构建工具把选中的运算翻译成自定义指令，运行时再由解释器读取指令。浏览器依旧运行 JavaScript，里面多了一层自己的指令规则。下面只实现解释器，字节码由我们手写。

## 先约定三条指令

| 编号 | 指令 | 会做什么 |
| --- | --- | --- |
| 1 | PUSH | 再读一个数，把它放到栈顶 |
| 2 | SUB | 弹出右值，再弹出左值，把差放回去 |
| 0 | HALT | 检查栈里只剩一个结果，返回它 |

栈是一种后进先出的容器。`pc` 是下一次要读的位置。读到 `1` 后还要取一个操作数，所以第一步走完，`pc` 从 0 到了 2。

## 让它跑起来

装好 [Node.js](https://nodejs.org/zh-cn)，把代码保存为 `vm.mjs`，执行 `node vm.mjs`。

```js
function run(code) {
  const stack = []
  let pc = 0
  while (pc < code.length) {
    const op = code[pc++]
    if (op === 1) {
      if (pc >= code.length) throw Error('缺少操作数')
      stack.push(code[pc++])
    } else if (op === 2) {
      if (stack.length < 2) throw Error('栈里不够两个数')
      const right = stack.pop()
      const left = stack.pop()
      stack.push(left - right)
    } else if (op === 0) {
      if (stack.length !== 1) throw Error('结果数量不对')
      return stack.pop()
    } else throw Error('未知指令')
  }
  throw Error('缺少结束指令')
}
console.log(run([1, 9, 1, 4, 2, 0]))
console.log(run([1, 4, 1, 9, 2, 0]))
```

第一行输出 `5`，第二行输出 `-5`。下面是第一行的完整过程，右端是栈顶。

```text
位置       动作          栈
0          PUSH 9       [9]
2          PUSH 4       [9, 4]
4          SUB          [5]
5          HALT         取出 5
```

如果你把两次 `pop` 写进 `stack.pop() - stack.pop()`，先拿到的就是 4，结果会变成 -5。换成加法就看不出顺序错了，这也是我们选减法做练习的原因。

## 什么时候才算虚拟化

第一篇的 `switch` 直接操作游乐卡的字段。这里的解释器根本不认识游乐卡，换一串指令就能算另一道题。判断两者时，找一找有没有独立的指令序列、读指令的位置，以及按编号执行的规则。

试试 `[1, 9, 1, 4, 2, 1, 2, 2, 0]`。答案是 `3`，中间那个 `2` 有时是指令，有时是数值，全看读取它时正在做什么。把最后的 `0` 删掉，解释器会提示「缺少结束指令」。

这个例子只支持整数减法的演示。要覆盖普通 JavaScript，还得处理作用域、异常和对象语义。多一层解释也有运行成本。仅凭一个项目里有字节码，推不出整套 SDK 都做过虚拟化。
