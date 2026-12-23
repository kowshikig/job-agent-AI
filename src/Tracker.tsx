import { useEffect, useState } from 'react'

type Application = { company: string; role: string; savedAt: string; matched?: string[]; missing?: string[] }

export function Tracker() {
  const [items, setItems] = useState<Application[]>([])
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [error, setError] = useState('')

  async function send(body: object) {
    setError('')
    try {
      const res = await fetch('/api/tracker', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setItems(data.applications)
      return true
    } catch {
      setError('Could not update the tracker. Check that the server is running.')
      return false
    }
  }

  useEffect(() => { send({ action: 'list' }) }, [])

  return (
    <div className="tracker">
      <h1>Your applications</h1>
      <form onSubmit={async e => {
        e.preventDefault()
        if (await send({ action: 'add', company, role })) { setCompany(''); setRole('') }
      }}>
        <input required aria-label="Company" placeholder="Company" value={company} onChange={e => setCompany(e.target.value)} />
        <input required aria-label="Role" placeholder="Role" value={role} onChange={e => setRole(e.target.value)} />
        <button>Add job</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {!items.length && !error && <p>No applications yet. Save a match or add one above.</p>}
      {[...items].reverse().map(a => {
        const total = (a.matched?.length ?? 0) + (a.missing?.length ?? 0)
        return (
          <article key={a.savedAt}>
            <i aria-hidden="true">{a.company.charAt(0).toUpperCase()}</i>
            <div>
              <b>{a.company}</b>
              <span>{a.role}</span>
              <small>{new Date(a.savedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
            </div>
            {total > 0 && <em>{Math.round((a.matched!.length / total) * 100)}% match</em>}
            <button className="trash" aria-label={`Delete ${a.company}`} title="Delete"
              onClick={() => { if (confirm(`Delete ${a.company}?`)) send({ action: 'delete', savedAt: a.savedAt }) }}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
              </svg>
            </button>
          </article>
        )
      })}
    </div>
  )
}

