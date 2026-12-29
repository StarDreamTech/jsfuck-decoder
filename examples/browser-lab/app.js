const ARTICLE_IDS = [182,183,184,185,186,187]
const experiments = [
  ['05','Wasm','交换两个输入','同一个模块，两次减法。','5\n-5'],
  ['06','DataView','先读高位还是低位','同一段字节，按两种顺序读取。','258\n513\n3 1\n770'],
  ['07','Worker','发送后修改第一笔','主线程改成 9，后台收到多少？','9\n10000'],
  ['08','MessageChannel','交出缓冲区','对照两个视图和原始的四个字节。','0 0\n2 4\n126 1 2 0'],
  ['09','iframe','确认回信的窗口','在两个本地端口之间完成问答。','card:ready'],
  ['10','Deflate','一次和一百次','比较原始大小、压缩大小和还原结果。',null]
]
const grid = document.querySelector('#grid')
const all = document.querySelector('#all')
const cards = experiments.map(([id,label,title,description,expected],i) => {
  const card = document.querySelector('template').content.firstElementChild.cloneNode(true)
  const find = selector => card.querySelector(selector)
  find('b').textContent = id + ' / ' + label
  find('h2').textContent = title
  find('p').textContent = description
  find('a').href = 'https://blog.stardreamfly.com/p/' + ARTICLE_IDS[i] + '/'
  const button = find('button')
  const out = find('pre')
  const state = find('small')
  state.textContent = id + '.js'
  grid.append(card)
  async function execute() {
    if (button.disabled) return
    button.disabled = true
    all.disabled = true
    card.dataset.state = 'running'
    state.textContent = '运行中…'
    out.textContent = ''
    const rows = []
    try {
      const example = await import('./' + id + '.js')
      await example.run({log: (...args) => rows.push(args.join(' '))})
      const result = rows.join('\n')
      const ok = expected === null ? /^5 \d+ true\n500 \d+ true$/.test(result) : result === expected
      card.dataset.state = ok ? 'ok' : 'changed'
      out.textContent = result
      state.textContent = ok ? '与示例一致' : '输出有变化'
    } catch (err) {
      card.dataset.state = 'failed'
      out.textContent = err.message
      state.textContent = '运行出错'
    } finally {
      button.disabled = false
      button.textContent = '再运行'
      all.disabled = Boolean(grid.querySelector('[data-state="running"]'))
      document.querySelector('#summary').textContent = grid.querySelectorAll('[data-state="ok"]').length + ' / 6 与示例一致'
    }
  }
  button.onclick = execute
  return execute
})
all.onclick = () => Promise.all(cards.map(run => run()))
