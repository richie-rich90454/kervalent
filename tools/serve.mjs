import { createServer } from 'node:http'
import { existsSync, statSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { extname } from 'node:path'
const root = resolve('dist'),
  port = Number(process.env.PORT || 4173)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.json': 'application/json',
  '.txt': 'text/plain',
  '.mp4': 'video/mp4',
}
const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/')
createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  let pathname
  try {
    pathname = decodeURIComponent(url.pathname)
  } catch {
    res.writeHead(400)
    res.end()
    return
  }
  let f = resolve(root, '.' + pathname.slice(base.length - 1))
  if (!pathname.startsWith(base) || !(f + sep).startsWith(root + sep)) f = root + '/not-a-page'
  if (existsSync(f) && statSync(f).isDirectory()) {
    if (!pathname.endsWith('/')) {
      res.writeHead(301, { Location: url.pathname + '/' })
      res.end()
      return
    }
    f += '/index.html'
  }
  if (!existsSync(f)) {
    f = root + '/404.html'
    res.statusCode = 404
  }
  if (!existsSync(f)) {
    res.end('Missing page')
    return
  }
  res.setHeader('Content-Type', types[extname(f)] || 'application/octet-stream')
  res.setHeader('Cache-Control', /\.(webp|woff2|jpg)$/.test(f) ? 'public,max-age=86400' : 'no-cache')
  res.end(readFileSync(f))
}).listen(port, '127.0.0.1', () => console.log('Serving http://127.0.0.1:' + port + base))
