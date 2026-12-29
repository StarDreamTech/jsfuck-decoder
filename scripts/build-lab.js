import { pathToFileURL } from 'node:url'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import wabtFactory from 'wabt'

// Extract only reviewed examples checked into docs. No user input or decoded content.
const guides = ['05-wasm', '06-dataview', '07-worker', '08-channel', '09-iframe', '10-deflate']
export async function buildLab(dir = 'dist/browser-lab') {
  mkdirSync(dir, { recursive:true })
  const write = (name, data) => writeFileSync(join(dir, name), data)
  for (const name of ['index.html', 'style.css', 'app.js', 'card.html', 'serve.mjs', 'README.md']) {
    copyFileSync('examples/browser-lab/' + name, join(dir, name))
  }
  copyFileSync('LICENSE', join(dir, 'LICENSE'))
  for (const filename of guides) {
    const source = readFileSync('docs/' + filename + '.md', 'utf8')
    const code = [...source.matchAll(/^```(js|wat)\n([\s\S]*?)^```$/gm)].map(match => match[2])
    const id = filename.slice(0, 2)
    if (id === '05') {
      const wat = code.shift()
      write('card.wat', wat)
      const wabt = await wabtFactory()
      const module = wabt.parseWat('card.wat', wat)
      try {
        module.validate()
        write('card.wasm', module.toBinary({}).buffer)
      } finally {
        module.destroy()
      }
    }
    if (id === '07') write('sum-worker.js', code.shift())
    if (id === '09') write('card.js', code.shift())
    if (!code.length) throw Error('Missing example for ' + id)
    write(id + '.js', 'export async function run(console) {\n' + code.join('\n') + '}\n')
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await buildLab()
  console.log('dist/browser-lab · 6 browser experiments')
}
