import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validBoards } from './shared.mjs'

const root = dirname(fileURLToPath(import.meta.url))
const dist = join(root, 'dist')
export const file = join(process.env.MAS_DATA_DIR || join(root, '.data'), 'boards.json')

export function readStore(path = file) {
  if (!existsSync(path)) return { revision: 0, boards: null }
  const data = JSON.parse(readFileSync(path, 'utf8'))
  if (!Number.isSafeInteger(data.revision) || !validBoards(data.boards))
    throw Error('저장 파일 형식을 확인하세요.')
  return data
}

export async function api(req, res, next) {
  if (req.url !== '/api/boards') return next()
  function reply(status, value = {}) {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    res.end(JSON.stringify(value))
  }
  const host = req.headers.host
  if (
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
    (req.headers.origin && req.headers.origin !== 'http://' + host)
  )
    return reply(403)
  try {
    if (req.method === 'GET') return reply(200, { ...readStore(), project: root })
    if (req.method !== 'PUT') return reply(405)
    if (req.headers['content-type'] !== 'application/json') return reply(415)
    const chunks = []
    let length = 0
    for await (const buf of req) {
      length += buf.length
      if (length > 4 * 1024 * 1024) return reply(413)
      chunks.push(buf)
    }
    let payload
    try {
      payload = JSON.parse(Buffer.concat(chunks).toString())
    } catch {
      return reply(400)
    }
    if (!validBoards(payload?.boards)) return reply(422)
    // No awaits between revision check and rename. Stale tabs cannot replace newer changes.
    const last = readStore()
    if (payload.revision !== last.revision) return reply(409)
    const revision = last.revision + 1
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file + '.tmp', JSON.stringify({ revision, boards: payload.boards }, null, 2))
    renameSync(file + '.tmp', file)
    reply(200, { revision })
  } catch (err) {
    console.error(err.message)
    reply(500)
  }
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
export function makeServer() {
  return createServer((req, res) =>
    api(req, res, () => {
      try {
        const url = new URL(req.url, 'http://localhost')
        const target = resolve(
          dist,
          '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)),
        )
        if (!target.startsWith(dist + sep) || !mime[extname(target)]) throw Error()
        const content = readFileSync(target)
        res.writeHead(200, {
          'Content-Type': mime[extname(target)],
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy':
            "default-src 'self'; script-src 'self' https://apis.google.com; frame-src https://mas-planner-1508.firebaseapp.com https://accounts.google.com; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://apis.google.com https://mas-planner-1508.firebaseapp.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.googleusercontent.com; frame-ancestors 'none'; base-uri 'none'",
        })
        res.end(content)
      } catch {
        res.writeHead(404).end()
      }
    }),
  )
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!existsSync(join(dist, 'index.html')))
    throw Error('먼저 npm run build 명령으로 빌드해 주세요.')
  const port = Number(process.env.PORT || 4317)
  const url = 'http://127.0.0.1:' + port
  const open = process.argv.includes('--open') && process.platform === 'win32'
  const launch = () => {
    console.log('MaS  ' + url)
    if (open)
      spawn('explorer.exe', [url], { windowsHide: true, stdio: 'ignore' })
        .on('error', () => console.log(url))
        .unref()
  }
  makeServer()
    .once('error', async (err) => {
      if (open && err.code === 'EADDRINUSE') {
        try {
          const response = await fetch(url + '/api/boards', {
            signal: AbortSignal.timeout(2000),
            redirect: 'error',
          })
          if ((await response.json()).project === root) {
            launch()
            return
          }
        } catch {
          /* The port belongs to another app. */
        }
      }
      process.exitCode = 1
      console.error(err.message)
    })
    .listen(port, '127.0.0.1', launch)
}
