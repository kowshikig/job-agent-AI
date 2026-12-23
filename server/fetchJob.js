import { lookup } from 'node:dns/promises'

const PRIVATE = /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::|f[cd]|fe80)/i

async function assertPublic(url) {
  if (!/^https?:$/.test(url.protocol)) throw new Error('Use an http or https link')
  const addresses = await lookup(url.hostname, { all: true })
  if (addresses.some(a => PRIVATE.test(a.address))) throw new Error('That address is not allowed')
}

const clean = html => html
  .replace(/<(script|style|nav|footer|svg)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/(p|div|li|h\d|tr)>|<br\s*\/?>/gi, '\n')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim()

function findPosting(node) {
  if (!node || typeof node !== 'object') return null
  if (node['@type'] === 'JobPosting') return node
  for (const child of Object.values(node)) {
    const hit = findPosting(child)
    if (hit) return hit
  }
  return null
}

export function extract(html) {
  let job = null
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { job ??= findPosting(JSON.parse(m[1])) } catch { /* skip broken blocks */ }
  }
  if (!job) return clean(html).slice(0, 8000)
  const place = [job.jobLocation].flat()[0]?.address
  const pay = job.baseSalary?.value
  const amount = pay && [pay.minValue ?? pay.value, pay.maxValue].filter(Boolean).join(' to ')
  return [
    job.title,
    job.hiringOrganization?.name,
    job.datePosted && `Posted on ${String(job.datePosted).slice(0, 10)}`,
    job.validThrough && `Apply by: ${String(job.validThrough).slice(0, 10)}`,
    place && `Location: ${[place.addressLocality, place.addressRegion].filter(Boolean).join(', ')}`,
    job.jobLocationType === 'TELECOMMUTE' && 'Remote',
    amount && `Salary: ${job.baseSalary.currency ?? ''} ${amount} per ${pay.unitText ?? 'period'}`,
    clean(String(job.description ?? '')),
  ].filter(Boolean).join('\n').slice(0, 8000)
}

export async function fetchJob(link) {
  let url = new URL(link)
  for (let hop = 0; hop < 5; hop++) {
    await assertPublic(url)
    const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'Mozilla/5.0' } })
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      url = new URL(res.headers.get('location'), url)
      continue
    }
    const text = res.ok ? extract(await res.text()) : ''
    if (text.length < 300) throw new Error('This site blocked the app or loads the job with JavaScript. Paste the description instead.')
    return text
  }
  throw new Error('Too many redirects')
}
