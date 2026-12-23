import { readFile, writeFile } from 'node:fs/promises'

async function read() {
  try { return JSON.parse(await readFile('applications.json', 'utf8')) }
  catch (e) { if (e.code === 'ENOENT') return []; throw e }
}

export async function tracker({ action, company, role, savedAt }) {
  let all = await read()
  if (action === 'add') {
    if (!company?.trim() || !role?.trim()) throw new Error('Enter a company and a role')
    all.push({ company: company.trim(), role: role.trim(), savedAt: new Date().toISOString() })
  } else if (action === 'delete') all = all.filter(a => a.savedAt !== savedAt)
  if (action !== 'list') await writeFile('applications.json', JSON.stringify(all, null, 2))
  return { applications: all }
}