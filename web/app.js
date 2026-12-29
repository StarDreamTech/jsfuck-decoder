const el = id => document.getElementById(id)
const input = el('input')
const output = el('output')
const choices = [...document.querySelectorAll('[data-example]')]
const url = URL.createObjectURL(new Blob([WORKER_CODE], {type:'text/javascript'}))
let active, timer, value
const guide = document.querySelectorAll('article')
function navigate() {
  const page = [...guide].find(a => '#' + a.id === location.hash)
  el('tool').hidden = Boolean(page)
  el('reader').hidden = !page
  for (const article of guide) article.hidden = article !== page
  for (const a of document.querySelectorAll('nav a, .toc a')) {
    const current = a.closest('nav') ? (page ? '#guide-1' : '#decode') : location.hash
    if (a.hash === current) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  document.title = (page || el('tool')).querySelector('h1').textContent + ' · 星梦技术实验室'
  window.scrollTo(0,0)
}
function stop() {
  clearTimeout(timer)
  active?.terminate()
  active = null
}
function reset() {
  stop()
  output.value = ''
  el('raw').hidden = true
  el('raw').open = false
  el('raw').querySelector('pre').textContent = ''
  value = undefined
  output.closest('section').classList.remove('error')
  el('status').textContent = '等待输入'
  el('copy').disabled = el('display').disabled = true
  el('copy').textContent = '复制结果'
  el('display').setAttribute('aria-pressed','false')
  el('display').textContent = '显示转义'
  el('size').textContent = input.value.length.toLocaleString() + ' 字符'
  el('run').disabled = !input.value.trim()
  choices.forEach((btn, i) => btn.setAttribute('aria-pressed', String(input.value === SAMPLES[i])))
  el('hint').textContent = '按 Ctrl 或 ⌘ 加回车解码。未知调用会停止解析，请勿直接运行输出内容。'
}
function display(escaped) {
  output.value = escaped ? JSON.stringify(value) : value
  el('display').setAttribute('aria-pressed',String(escaped))
  el('display').textContent = escaped ? '显示原文' : '显示转义'
  el('copy').textContent = '复制结果'
}
function finish(result) {
  stop()
  el('run').disabled = false
  if (result.error) {
    output.closest('section').classList.add('error')
    output.value = result.error
    el('status').textContent = '已停止'
    return
  }
  const types = {string:'字符串', source:'源码', boolean:'布尔值', number:'数字', array:'数组'}
  el('status').textContent = (types[result.kind] || result.kind) + ' · ' + result.nodes.toLocaleString() + ' 个节点'
  value = result.text
  el('copy').disabled = el('display').disabled = false
  display(value === '' || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))
  if (result.literalBody) {
    el('raw').querySelector('pre').textContent = result.literalBody
    el('raw').hidden = false
  }
  if (result.wrapper) el('hint').textContent = '识别到 ' + result.wrapper + ' 外壳。这里只展示源码，未执行。'
  if (input.value === SAMPLES[0]) el('hint').textContent = '左边拼出字符串 "false"，右边算出下标 1，取到第二个字母 a。'
}
function run() {
  reset()
  if (el('run').disabled) return
  el('status').textContent = '正在解析…'
  el('run').disabled = true
  const failed = () => finish({error:'解析线程无法启动，请使用命令行版本。'})
  try {
    const worker = active = new Worker(url)
    worker.onmessage = e => { if (worker === active) finish(e.data) }
    worker.onerror = () => { if (worker === active) failed() }
    timer = setTimeout(() => finish({error:'解析超过 5 秒，已停止。'}),5000)
    worker.postMessage(input.value)
  } catch { failed() }
}
input.oninput = reset
input.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run() } }
el('run').onclick = run
el('clear').onclick = () => { input.value = ''; reset(); input.focus() }
el('display').onclick = () => display(el('display').getAttribute('aria-pressed') !== 'true')
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(output.value)
    el('copy').textContent = '已复制'
  } catch {
    output.select()
    el('hint').textContent = '结果已选中，请按 Ctrl+C 或 ⌘C 复制。'
  }
}
choices.forEach((button,i) => { button.onclick = () => { input.value = SAMPLES[i]; run() } })
window.onhashchange = navigate
navigate()
choices[0].click()
