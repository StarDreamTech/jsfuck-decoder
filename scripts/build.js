import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { build } from 'esbuild'
import { marked } from 'marked'

const read = file => readFileSync(file, 'utf8')
const docs = readdirSync('docs').filter(file => /^\d\d-.*\.md$/.test(file)).sort()
const labels = ['JS 混淆','JSFuck','JSVMP','LLVM IR','Wasm','DataView','Worker','MessageChannel','iframe','Deflate']
if (docs.length !== labels.length) throw Error('Missing guide label')
const titles = docs.map(path => read('docs/' + path).split('\n')[0].slice(2))
const lessons = labels.map((label,i) =>
  '<a href="#guide-' + (i+1) + '"><b>' + String(i+1).padStart(2,'0') + ' / ' + label + '</b>' +
  titles[i].split('，').slice(1).join('，') + '</a>').join('')
const articles = docs.map((file,i) => {
  const next = docs[i+1] ? '<a class="next" href="#guide-' + (i+2) + '">下一篇 · ' + titles[i+1] + ' →</a>'
    : '<a class="next" href="#decode">返回解码器 →</a>'
  return '<article hidden id="guide-' + (i+1) + '">' + marked.parse(read('docs/' + file)) + next + '</article>'
}).join('\n')
const worker = await build({entryPoints:['web/worker.js'], bundle:true, write:false, minify:true, target:'es2020'})
const samples = ['(![]+[])[+!![]]', read('examples/star.txt').trim(), read('test/fixtures/escaped.txt').trim()]
const js = 'const WORKER_CODE = ' + JSON.stringify(worker.outputFiles[0].text) +
  '\nconst SAMPLES = ' + JSON.stringify(samples) + '\n' + read('web/app.js')
const html = read('web/index.html')
  .replace('/*STYLE*/', () => read('web/style.css'))
  .replaceAll('<!--LESSONS-->', () => lessons)
  .replace('<!--ARTICLES-->', () => articles)
  .replace('<!--NOTICE-->', () => 'Acorn\n' + read('node_modules/acorn/LICENSE').replaceAll('<','&lt;'))
  .replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'))
mkdirSync('dist',{recursive:true})
writeFileSync('dist/JSFuck.html',html)
console.log('dist/JSFuck.html · ' + docs.length + ' guides, offline decoder')
