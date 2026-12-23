import { useState } from 'react'

export function Resume({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function upload(file?: File) {
    if (!file) return
    setBusy(true); setFailed(false)
    try {
      let text: string
      if (file.name.toLowerCase().endsWith('.pdf')) {
        const { extractText, getDocumentProxy } = await import('unpdf')
        const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()))
        text = (await extractText(pdf, { mergePages: true })).text
      } else text = await file.text()
      if (!text.trim()) throw new Error('empty')
      setName(file.name)
      onChange(text.slice(0, 10000))
    } catch {
      setFailed(true)
    } finally { setBusy(false) }
  }

  const added = Boolean(value.trim())

  return (
    <div className="resume">
      <div className="resume-row">
        <label className={added ? 'added' : ''} onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); upload(e.dataTransfer.files[0]) }}>
          <input type="file" accept=".pdf,.txt" onChange={e => { upload(e.target.files?.[0]); e.target.value = '' }} />
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={added ? 'M5 12l5 5 9-10' : 'M12 16V4M7 9l5-5 5 5M5 20h14'} />
          </svg>
          <span>
            <b>{busy ? 'Reading…' : added ? name || 'Resume added' : 'Add your resume'}</b>
            {added && <small>Click to replace</small>}
          </span>
        </label>
        {added && (
          <button type="button" aria-label="Remove resume" title="Remove resume" onClick={() => { setName(''); onChange('') }}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
            </svg>
          </button>
        )}
      </div>
      {failed && (
        <>
          <p role="alert">Couldn’t read that file. Paste your resume text instead.</p>
          <textarea aria-label="Resume text" maxLength={10000} onChange={e => onChange(e.target.value)} />
        </>
      )}
    </div>
  )
}

