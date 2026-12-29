# Deflate 压缩实测，为什么 5 个字节压完变成了 13 个

游乐卡只记了一笔扣次，内容是 `9-4=5`。把这条记录交给浏览器压缩，数据反而大了。把同样的记录连写 100 遍，结果会怎样？

[下载实验包](https://github.com/StarDreamTech/jsfuck-decoder/releases/latest/download/browser-lab.zip)，解压后运行 `node serve.mjs`，打开第 10 个实验。也可以把下方代码存成 `size.mjs`，用 Node.js 20 或更新版本运行 `node size.mjs`。

## 先量字节，再量压缩结果

```js
async function measure(text) {
  const input = new TextEncoder().encode(text)
  const stream = new Blob([input]).stream()
    .pipeThrough(new CompressionStream('deflate'))
  const packed = await new Response(stream).arrayBuffer()

  const restored = new Blob([packed]).stream()
    .pipeThrough(new DecompressionStream('deflate'))
  const output = await new Response(restored).text()
  console.log(input.byteLength, packed.byteLength, output === text)
}
await measure('9-4=5')
await measure('9-4=5'.repeat(100))
```

三列依次是输入字节数、压缩字节数、解压后是否和原文相同。我用 Node.js 26.13.1 得到下面两行。不同实现选择的压缩策略可能不同，字节数也可能变化。

```text
5 13 true
500 18 true
```

第一组多了 8 个字节，第二组省了 482 个字节。最后一列同样重要。只比较大小，发现不了读回来的内容是否完整。

## 短记录为什么会变大

Deflate 可以用较短的描述指向前面出现过的一段字节。第一笔记录几乎没什么能复用，重复一百遍后，后续记录就有大量相同片段。

还有一笔固定开销。按[浏览器压缩流规范](https://compression.spec.whatwg.org/)，`deflate` 使用 zlib 格式，除了压缩数据，还要放入头部和校验信息。这解释了为什么很短的输入可能变大。不能把这次多出的 8 字节当成所有输入的固定差值。

| 写入格式 | 读取时应选的格式 |
| --- | --- |
| `deflate`，带 zlib 封装 | `deflate` |
| `deflate-raw`，原始 DEFLATE 数据 | `deflate-raw` |
| `gzip`，带 gzip 封装 | `gzip` |

## 把实验换成你的数据

把第二行调用改成 `await measure('星锁')`。这两个汉字的 JavaScript 字符串长度为 2，用 [TextEncoder](https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder/encode) 编成 UTF-8 后占 6 个字节。评估传输成本时要从字节数开始算。

接入时先测有代表性的记录，再比较完整请求的体积和处理耗时。若两端协议都允许发送原文，可以在压缩后更小时才采用压缩，并明确标记格式。这里演示的是压缩与还原，接收方不需要密钥就能读回原文。
