# MessageChannel 实战，发完消息后数组怎么变空了

同事发来一条日志。传之前数组有 4 个字节，传完变成 0 个，接收方却读出了完整的 4 个字节。数据跑到哪儿去了？

先在同一页复现，省去线程和网络的干扰。下载[浏览器实验包](https://github.com/StarDreamTech/jsfuck-decoder/releases/latest/download/browser-lab.zip)，解压后执行 `node serve.mjs`，打开第 08 个实验。以下两段也可以一起放在一个浏览器模块脚本中运行。

## 两个端口，一条双向通道

[MessageChannel](https://developer.mozilla.org/en-US/docs/Web/API/MessageChannel) 会产生一对相连的端口。发到 `port1` 的消息由 `port2` 接收，回信可以走反方向。

```js
const { port1, port2 } = new MessageChannel()
const packet = Uint8Array.of(0x7e, 1, 2, 0)
const id = packet.subarray(1, 3)
const arrived = new Promise(resolve => {
  port2.onmessage = event => resolve(event.data)
})
```

`packet` 是整条记录，`id` 指向中间两个字节。两个视图共用一块内存。用 `onmessage` 赋值会自动开始接收消息，如果改用 `addEventListener`，记得调用 [port2.start()](https://developer.mozilla.org/en-US/docs/Web/API/MessagePort/start)。

## 让缓冲区换个所有者

```js
try {
  port1.postMessage(id, [id.buffer])
  console.log(packet.byteLength, id.byteLength)
  const received = await arrived
  console.log(received.byteLength, received.buffer.byteLength)
  console.log(...new Uint8Array(received.buffer))
} finally {
  port1.close()
  port2.close()
}
```

运行后得到三行输出。

```text
0 0
2 4
126 1 2 0
```

第一行说明发送端原来的缓冲区已经分离，两个视图一起失去了对那块数据的访问。第二行显示接收方拿到长度为 2 的视图，背后的缓冲区却有 4 个字节。第三行连版本号和状态位都读了出来。

[转移列表](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects) 指定哪些资源要移交所有权。消息本身仍要包含对应资源或引用它的视图，接收方才能找到它。

## 如果只想发送卡号

把 `port1.postMessage(id, [id.buffer])` 换成下面两行。

```text
const onlyId = id.slice()
port1.postMessage(onlyId, [onlyId.buffer])
```

再运行，前三行将变成 `4 2`、`2 2`、`1 2`。这次先复制出一块独立的小缓冲区，再把它转走。原记录仍能用，接收方恰好拿到所需的两个字节。

选传递方式时先回答两个问题。发送方之后还要读这份记录吗？接收方应当看见整条记录吗？这两个答案比「转移比复制快」更能帮你选对写法。
