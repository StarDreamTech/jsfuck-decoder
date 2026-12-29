# Web Worker 入门，把一万笔扣次记录交给后台计算

游乐园闭园了。页面需要把一万笔扣次记录相加，工作人员还在输入下一张卡号。如果统计很耗时，输入要等多久才能出现在屏幕上？

浏览器的主线程要处理界面事件和页面更新。把一大段同步计算放进 `async` 函数，执行到那段计算时，它依然会占用当前线程。[Web Worker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) 能给计算单独的执行环境，页面通过消息拿回结果。

## 先分清谁负责什么

```text
页面      创建 Worker → 发送扣次记录 ────────────→ 接到总数，更新页面
                            │                          ↑
后台线程                     └─ 逐笔相加 → 发回结果 ─────┘
```

[下载实验包](https://github.com/StarDreamTech/jsfuck-decoder/releases/latest/download/browser-lab.zip)，解压后用 Node.js 20 或更新版本执行 `node serve.mjs`，打开第 07 个实验。用本地 HTTP 服务可以让页面和 Worker 从同一个源加载。

## 写一个只管加法的 Worker

把下面的代码放在 `sum-worker.js`。专用 Worker 可以接收消息、做计算和发回消息，页面里的 DOM 元素由主线程操作。

```js
self.onmessage = ({ data }) => {
  let total = 0
  for (const n of data) total += n
  self.postMessage(total)
}
```

主页面放在同一目录，下面这段用模块脚本运行。

```js
const worker = new Worker('./sum-worker.js')
const records = new Uint8Array(10_000).fill(1)
try {
  const total = await new Promise((resolve, reject) => {
    worker.onmessage = event => resolve(event.data)
    worker.onerror = () => reject(Error('统计失败'))
    worker.postMessage(records)
    records[0] = 9
    console.log(records[0])
  })
  console.log(total)
} finally {
  worker.terminate()
}
```

## 猜猜会得到 10000 还是 10008

第一行是 `9`，第二行是 `10000`。这里的普通 `Uint8Array` 通过 [postMessage](https://developer.mozilla.org/en-US/docs/Web/API/Worker/postMessage) 发送时，接收方得到独立副本。主页面随后改掉第一笔，后台拿到的那份仍是原来的数据。

把 `records[0] = 9` 移到 `postMessage` 前面再试，第二行才会变成 `10008`。这个实验看的是复制发生的时机，和哪一边跑得快无关。

## 用完就关，还是留着下次用

示例只提交一次任务，收到结果后调用 [terminate](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate)。若刚发出消息就终止线程，任务可能来不及完成。连续统计多张卡时，可以复用一个 Worker，给每个请求带上编号，让结果回到对应的卡片。

一万次简单加法通常很快。本例能证明消息如何交接，不能证明 Worker 在你的业务里一定更快。测量时把创建线程、复制记录和等待回包的时间都算进去。
