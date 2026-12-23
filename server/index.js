import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { start, advance } from './agent.js'
import { fetchJob } from './fetchJob.js'
import { readFile } from 'node:fs/promises'
import { join, extname } from 'node:path'

const runs = new Map()
const port = process.env.PORT || 3001
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }
let hits = new Map(), total = 0
setInterval(() => { hits = new Map(); total = 0 }, 10 * 60 * 1000).unref()
function limited(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0]
  hits.set(ip, (hits.get(ip) || 0) + 1)
  return hits.get(ip) > 20 || ++total > 100
}
async function page(req, res) {
  const dist = join(process.cwd(), 'dist')
  const path = req.url.split('?')[0]
  const file = join(dist, path === '/' ? 'index.html' : path)
  try {
    if (!file.startsWith(dist)) throw new Error('outside')
    const data = await readFile(file)
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' })
    res.end(data)
  } catch { res.writeHead(404); res.end('Not found') }
}
http.createServer(async (req, res) => {
  const send = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)) }
  if (req.method === 'GET') return page(req, res)
  try {
    if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) return send(404, { error: 'Not found' })
    if (req.url !== '/api/approve' && limited(req)) return send(429, { error: 'Too many checks. Try again in 10 minutes.' })
    let raw = ''
    for await (const chunk of req) { raw += chunk; if (raw.length > 40000) return send(413, { error: 'Job description is too long' }) }
    const body = JSON.parse(raw)
    if (req.url === '/api/fetch') return send(200, { text: await fetchJob(String(body.url)) })
    let id = body.id, run, approved
    if (req.url === '/api/run') { id = randomUUID(); run = start(String(body.job), String(body.resume || '').slice(0, 10000)) }
    else if (req.url === '/api/approve') { run = runs.get(id); approved = body.approved === true }
    if (!run) return send(404, { error: 'Run not found. Start again.' })
    runs.delete(id) // stops a double click from running a tool twice
    const out = await advance(run, approved)
    if (out.status === 'approval') runs.set(id, run)
    if (runs.size > 200) runs.delete(runs.keys().next().value)
    send(200, { id, ...out })
  } catch (e) { send(500, { error: e.message }) }
}).listen(port, process.env.PORT ? '0.0.0.0' : '127.0.0.1', () => console.log(`Agent server on :${port}`))

