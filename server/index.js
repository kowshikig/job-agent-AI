import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { start, advance } from './agent.js'
import { fetchJob } from './fetchJob.js'
import { tracker } from './tracker.js'

const runs = new Map()
http.createServer(async (req, res) => {
  const send = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)) }
  try {
    if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) return send(404, { error: 'Not found' })
    let raw = ''
    for await (const chunk of req) { raw += chunk; if (raw.length > 40000) return send(413, { error: 'Job description is too long' }) }
    const body = JSON.parse(raw)
    if (req.url === '/api/fetch') return send(200, { text: await fetchJob(String(body.url)) })
    if (req.url === '/api/tracker') return send(200, await tracker(body))
    let id = body.id, run, approved
    if (req.url === '/api/run') { id = randomUUID(); run = start(String(body.job), String(body.resume || '').slice(0, 10000)) }
    else if (req.url === '/api/approve') { run = runs.get(id); approved = body.approved === true }
    if (!run) return send(404, { error: 'Run not found. Start again.' })
    runs.delete(id) // stops a double click from running a tool twice
    const out = await advance(run, approved)
    if (out.status === 'approval') runs.set(id, run)
    send(200, { id, ...out })
  } catch (e) { send(500, { error: e.message }) }
}).listen(3001, '127.0.0.1', () => console.log('Agent server on :3001'))

