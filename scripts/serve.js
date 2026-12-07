'use strict'

// Serves src/ for local development: npm run dev, then open
// http://localhost:8000 (set PORT to use another port).
const { createServer } = require('node:http')
const { readFile } = require('node:fs/promises')
const path = require('node:path')

const root = path.join(__dirname, '..', 'src')
const port = Number(process.env.PORT) || 8000

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml'
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  const file = path.join(root, decodeURIComponent(pathname === '/' ? '/index.html' : pathname))

  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403).end()
    return
  }

  try {
    const body = await readFile(file)
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    })
    res.end(body)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found')
  }
}).listen(port, () => {
  console.log(`CMPR em http://localhost:${port}`)
})
