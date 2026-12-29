import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const host = '127.0.0.1'
const pages = ['index.html','app.js','style.css','card.wasm','sum-worker.js',
  '05.js','06.js','07.js','08.js','09.js','10.js']
const types = { html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8',
  css:'text/css; charset=utf-8', wasm:'application/wasm' }
function serve(port, files) {
  const server = createServer(async (req,res) => {
    const path = req.url === '/' ? 'index.html' : req.url.slice(1)
    if (req.headers.host !== host + ':' + port || req.method !== 'GET' || !files.includes(path)) {
      res.writeHead(404).end()
      return
    }
    try {
      const data = await readFile(new URL(path, import.meta.url))
      res.writeHead(200, {
        'Content-Type':types[path.split('.').pop()],
        'Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; frame-src http://127.0.0.1:4174; frame-ancestors " +
          (port === 4174 ? "http://127.0.0.1:4173" : "'none'") + "; base-uri 'none'; object-src 'none'"
      })
      res.end(data)
    } catch {
      res.writeHead(404).end()
    }
  })
  return new Promise((resolve,reject) => {
    server.once('error',reject)
    server.listen(port, host, () => resolve(server))
  })
}
const servers = []
try {
  servers.push(await serve(4174, ['card.html','card.js']))
  servers.push(await serve(4173, pages))
  console.log('http://127.0.0.1:4173/  ·  按 Ctrl+C 结束两个本地服务')
} catch (error) {
  for (const server of servers) server.close()
  console.error('启动失败，请检查本机 4173、4174 端口。', error.code)
  process.exitCode = 1
}
