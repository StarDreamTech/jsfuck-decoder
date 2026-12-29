# 跨源 iframe 通信，怎样确认回信来自刚打开的窗口

售票页嵌入了一张游乐卡。两个页面都跑在本机，一个端口是 4173，另一个是 4174。父页面想知道卡片是否准备好，能直接读取里面的按钮吗？

[同源策略](https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy) 比较协议、主机和端口。这里端口不同，两个页面就属于不同的源。我们约定一问一答，让卡片自己回报状态。

## 在本机打开两个源

[下载配套实验](https://github.com/StarDreamTech/jsfuck-decoder/releases/latest/download/browser-lab.zip)，解压后运行 `node serve.mjs`，按终端提示打开第 09 个实验。请保留地址中的 `127.0.0.1`。如果把它换成 `localhost`，消息里出现的源也会变。

```text
父页面   http://127.0.0.1:4173    ── card:ping ──→   卡片
卡片     http://127.0.0.1:4174    ── card:ready ─→   父页面
```

## 先写卡片的回信规则

下面是卡片页 `card.html` 引入的脚本。父页面地址来自这次实验的固定配置。

```js
const host = 'http://127.0.0.1:4173'
window.addEventListener('message', event => {
  if (event.origin !== host || event.source !== window.parent) return
  if (event.data !== 'card:ping') return
  window.parent.postMessage('card:ready', host)
})
```

## 再让父页面发问

父页面用模块脚本运行下面的代码。先装好监听器，再插入 iframe，等子页面加载完成后发问。

```js
const origin = 'http://127.0.0.1:4174'
const frame = document.createElement('iframe')
frame.title = '游乐卡通信实验'
frame.hidden = true
frame.src = origin + '/card.html'
const controller = new AbortController()
const { signal } = controller
let timer
try {
  const message = await new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(Error('等待卡片超时')), 3000)
    window.addEventListener('message', event => {
      if (event.origin !== origin) return
      if (event.source !== frame.contentWindow) return
      if (event.data !== 'card:ready') return
      resolve(event.data)
    }, { signal })
    frame.onload = () => frame.contentWindow.postMessage('card:ping', origin)
    document.body.append(frame)
  })
  console.log(message)
} finally {
  clearTimeout(timer)
  controller.abort()
  frame.remove()
}
```

## 三个判断，各自排除什么

- `origin` 核对发信时的来源。发信方也指定精确的 `targetOrigin`，避免把消息发给导航后换了源的页面。
- `source` 核对发信窗口。页面里就算嵌入两张同源卡片，也能分清是哪一张在回复。
- `data` 核对协议里约定的消息。本例只接受固定字符串。业务里用对象传参时，还需要逐项检查字段类型和允许的值。

正常输出是 `card:ready`。把卡片脚本里回复的词改成 `card:busy`，父页面会忽略它，三秒后提示超时。改完记得重载页面。

这个回信只说明页面完成了约定的问答。若涉及扣次、付款或验证结果，业务后端仍要独立核验。浏览器提供的通信边界和限制见 [Window.postMessage](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage)。
