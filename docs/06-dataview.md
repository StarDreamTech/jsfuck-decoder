# 二进制读写，同两个字节为何读出 258 和 513

读卡器发来四个字节。第一个标记版本，最后一个标记状态，中间两个记录卡号。硬件同事说卡号是 258，网页却显示 513。先把原始字节摆出来。

```text
偏移      0       1       2       3
十六进制  7e      01      02      00
含义      版本    └─ 卡号 ─┘      状态
```

在[实验包](https://github.com/StarDreamTech/jsfuck-decoder/releases/latest/download/browser-lab.zip)中运行 `node serve.mjs`，打开第 06 个实验。也可以把下面两段依次放在同一个 JavaScript 文件里运行，无需安装依赖。

## 先选对读数的起点

```js
const packet = Uint8Array.of(0x7e, 0x01, 0x02, 0)
const id = packet.subarray(1, 3)
const view = new DataView(id.buffer, id.byteOffset, id.byteLength)

console.log(view.getUint16(0, false))
console.log(view.getUint16(0, true))
```

`ArrayBuffer` 存着原始字节。`Uint8Array` 按一个字节一格查看，`DataView` 让你明确指定从哪里开始、一次读多宽、按什么顺序读。

`subarray(1, 3)` 选中偏移 1 和 2，右端的 3 不包含在内。新视图把自己的第一个字节称为位置 0，所以代码里传给 `getUint16` 的偏移是 0。

## 同一行字节有两种读法

| 第二个参数 | 高位字节 | 算式 | 结果 |
| --- | --- | --- | --- |
| `false`，大端 | `01` | 1 × 256 + 2 | 258 |
| `true`，小端 | `02` | 2 × 256 + 1 | 513 |

[DataView.getUint16](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/DataView/getUint16) 省略第二个参数时按大端读取。到底选哪一个，要看发送方约定的格式。

如果把构造器简写为 `new DataView(id.buffer)`，从位置 0 读到的将是 `7e 01`，十进制 32257。来回切换大小端也修不好起点偏了一字节的问题。

## 视图共享了什么

接在上面代码后运行。

```js
const snapshot = id.slice()
packet[1] = 3
console.log(id[0], snapshot[0])
console.log(view.getUint16(0, false))
```

输出是 `3 1` 和 `770`。原来的 [subarray](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/TypedArray/subarray) 与整包数据共用缓冲区，`slice()` 则留下了独立副本。`DataView` 再次读取时看见的已经是 `03 02`。

如果你只想把卡号交给另一个线程，先想清楚能不能把整块缓冲区一起交出去。即使 `id.byteLength` 是 2，`id.buffer.byteLength` 仍是 4。第 08 个实验会让这个差别直接显现出来。
