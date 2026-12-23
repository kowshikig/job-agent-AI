import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Dashboard } from './Dashboard'
import { Tracker, readItems, writeItems } from './Tracker'
import { Resume } from './Resume'
import './style.css'

type Step = { tool: string; input: string; output: string }
type Run = { id: string; status: 'approval' | 'done' | 'error'; steps: Step[]; answer?: string; pending?: string }

function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let frame = 0
    const began = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - began) / 1200, 1)
      setN(Math.round(to * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to])
  return <strong>{n}%</strong>
}

function App() {
  const [link, setLink] = useState('')
  const [resume, setResume] = useState(() => { try { return localStorage.getItem('resume') ?? '' } catch { return '' } })
  const updateResume = (text: string) => {
    setResume(text); setRun(null); setMatch(null)
    try { localStorage.setItem('resume', text) } catch { /* storage unavailable */ }
  }
  const [tab, setTab] = useState<'check' | 'tracker'>('check')
  const [job, setJob] = useState('')
  const [run, setRun] = useState<Run | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [match, setMatch] = useState<{ matched: string[]; missing: string[] } | null>(null)

  async function call(path: string, body: object) {
    setBusy(true); setError('')
    try {
      const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setRun(data)
      if (data.pending) setMatch(JSON.parse(data.pending))
      return true
    } catch (e) {
      setRun(null)
      setError(e instanceof Error ? e.message : 'Request failed')
    } finally { setBusy(false) }
  }

  async function check() {
    setRun(null); setMatch(null); setError(''); setBusy(true)
    let text = job
    if (link.trim()) {
      try {
        const res = await fetch('/api/fetch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: link.trim() }) })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        text = data.text
        setJob(text)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not read the link')
        setBusy(false)
        return
      }
    }
    await call('/api/run', { job: text, resume })
  }

  const total = match ? match.matched.length + match.missing.length : 0
  const score = match && total ? Math.round((match.matched.length / total) * 100) : 0
  const good = score >= 60

  return (
    <main>
      <nav>
        <button className={tab === 'check' ? '' : 'secondary'} onClick={() => setTab('check')}>Check a job</button>
        <button className={tab === 'tracker' ? '' : 'secondary'} onClick={() => setTab('tracker')}>Tracker</button>
      </nav>
      {tab === 'tracker' && <Tracker />}
      <div hidden={tab !== 'check'}>
      <h1>Is this job for you?</h1>
      <p className="lead">Drop in a job link and see how your resume matches.</p>
      <Resume value={resume} onChange={updateResume} />
      <form onSubmit={e => { e.preventDefault(); check() }}>
        <div className="search">
          <input type="url" aria-label="Job link" placeholder="Paste the job link" value={link} onChange={e => setLink(e.target.value)} />
          <button disabled={busy || !resume.trim() || (!link.trim() && !job.trim())}>{busy ? 'Working…' : 'Check'}</button>
        </div>
        {(link || job || run || error) && (
          <button type="button" className="secondary" disabled={busy}
            onClick={() => { setLink(''); setJob(''); setRun(null); setMatch(null); setError('') }}>
            Reset
          </button>
        )}
        <details>
          <summary>Link not working? Paste the description</summary>
          <textarea aria-label="Job description" value={job} onChange={e => { setJob(e.target.value); setLink('') }} />
        </details>
      </form>
      {busy && !match && <div className="skeleton" role="status" aria-label="Loading"><i /><i /><i /></div>}
      {error && <p role="alert">{error}</p>}
      {match && <Dashboard key={job} job={job} />}
      {match && (
        <div className={`result ${good ? 'good' : 'weak'}`} aria-live="polite">
          <CountUp to={score} />
          <h2>{good ? 'Strong match' : 'Gaps to close'}</h2>
          <p>{match.matched.length} of {total} skills found in your resume.</p>
          {(['matched', 'missing'] as const).map(k => (
            <ul key={k} aria-label={k}>
              {match[k].map(x => <li key={x} className={k}>{k === 'matched' ? '✓' : '✕'} {x}</li>)}
            </ul>
          ))}
        </div>
      )}
      {run?.status === 'approval' && (
        <section>
          <h2>Save this to your tracker?</h2>
          <button disabled={busy} onClick={async () => { const entry = JSON.parse(run.pending!)
            if (await call('/api/approve', { id: run.id, approved: true })) {
              writeItems([...readItems(), { ...entry, savedAt: new Date().toISOString() }])
              setTab('tracker')
            } }}>Save</button>
          <button className="secondary" disabled={busy} onClick={() => call('/api/approve', { id: run.id, approved: false })}>Don’t save</button>
        </section>
      )}
      {run?.answer && <p>{run.answer}</p>}
      </div>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

