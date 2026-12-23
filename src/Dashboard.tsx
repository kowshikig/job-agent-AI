const MY_YEARS = 4

export function findYears(job: string) {
  const m = job.match(/(\d{1,2})\s*(?:\+|(?:-|–|to)\s*(\d{1,2}))?\s*\+?\s*(?:years?|yrs?)(?!\s*(?:ago|old))/i)
  return m ? { min: Number(m[1]), text: m[0] } : null
}

export function findPosted(job: string) {
  const m = job.match(/(?:posted|listed)(?:\s+on)?\s*:?\s*((?:\d+\+?\s+(?:hour|day|week|month)s?\s+ago)|today|yesterday|\d{1,2}\s+[a-z]{3,9},?\s+\d{4}|[a-z]{3,9}\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})/i)
  return m ? m[1] : null
}

export function findLocation(job: string) {
  const labelled = job.match(/^\s*(?:job\s+|work\s+)?location\s*[:\-–]\s*(.+)$/im)
  if (labelled) return labelled[1].trim()
  const cities = job.match(/\b(Chennai|Bangalore|Bengaluru|Hyderabad|Pune|Mumbai|Delhi|Gurgaon|Gurugram|Noida|Kolkata|Coimbatore|Kochi)\b/gi)
  return cities ? [...new Set(cities)].join(', ') : null
}

const MODES = [
  ['Remote / WFH', /\b(remote(?!\s+(?:procedure|server|repositor))|wfh|work(?:ing)?[\s-]+from[\s-]+(?:home|anywhere))\b/i],
  ['Hybrid', /\bhybrid\b(?!\s+(?:mobile|app|cloud))/i],
  ['On-site', /\b(on-?site|work from (?:the )?office|in-office)\b/i],
] as const

const findExpiry = (job: string) =>
  job.match(/(?:apply by|apply before|closing date|last date(?: to apply)?|expires(?: on)?|valid (?:through|till|until))\s*[:\-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}\s+[a-z]{3,9},?\s+\d{4}|[a-z]{3,9}\s+\d{1,2},?\s+\d{4})/i)?.[1]

const findSalary = (job: string) =>
  job.match(/(?:salary|ctc|compensation)\s*:\s*(.*\d.*)/i)?.[1] ?? job.match(/(?:₹\s*)?\d+(?:\s*(?:-|–|to)\s*\d+)?\s*(?:LPA|lakhs?)\b/i)?.[0]

export function Dashboard({ job }: { job: string }) {
  const years = findYears(job)
  const posted = findPosted(job)
  const location = findLocation(job)
  const modes = MODES.filter(([, re]) => re.test(job)).map(([name]) => name)

  return (
    <div className="dashboard">
      <div>
        <span>Experience asked</span>
        <b>{years ? years.text : 'Not listed'}</b>
      </div>
      <div>
        <span>Your experience</span>
        <b>{MY_YEARS}+ years</b>
        {years && <small>{MY_YEARS >= years.min ? 'Meets the minimum' : 'Below the minimum'}</small>}
      </div>
      <div>
        <span>Job posted</span>
        <b>{posted ?? 'Not mentioned'}</b>
      </div>
      <div>
        <span>Location</span>
        <b>{location ?? 'Not mentioned'}</b>
      </div>
      <div>
        <span>Expires</span>
        <b>{findExpiry(job) ?? 'Not mentioned'}</b>
      </div>
      <div>
        <span>Salary</span>
        <b>{findSalary(job) ?? 'Not mentioned'}</b>
      </div>
      <div className="wide">
        <span>Work mode</span>
        <ul>
          {MODES.map(([name]) => (
            <li key={name} className={modes.includes(name) ? 'on' : ''}>{modes.includes(name) ? '✓ ' : ''}{name}</li>
          ))}
        </ul>
        {!modes.length && <small>Not mentioned</small>}
      </div>
    </div>
  )
}
