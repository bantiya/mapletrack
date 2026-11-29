// Backup file format (version 2): { app, version, exportedAt, universities, sections, schoolInfo }.
// Older backups are a bare array of courses; those are still accepted.
const DEFAULTS = { link: '', feesCad: null, feesApprox: false, feesNote: '', duration: '', deadline: '', appFee: '', comments: '', coop: false, status: 'Researching' }

export const makeBackup = ({ unis, sections, schoolInfo, traits }) => ({
  app: 'MapleTrack',
  version: 2,
  exportedAt: new Date().toISOString(),
  universities: unis,
  sections,
  schoolInfo,
  traits,
})

// Returns { universities, sections|null, schoolInfo|null }. Throws an Error with a readable message if the file is not a usable backup.
export function parseBackup(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  const list = Array.isArray(data) ? data : data?.universities
  if (!Array.isArray(list)) throw new Error('This does not look like a MapleTrack backup.')

  const seen = new Set()
  const universities = list.map((c, i) => {
    if (!c || typeof c.university !== 'string' || typeof c.course !== 'string') throw new Error(`Row ${i + 1} is missing a university or course name.`)
    let id = typeof c.id === 'string' && c.id ? c.id : `import-${Date.now().toString(36)}-${i}`
    if (seen.has(id)) id = `${id}-${i}`
    seen.add(id)
    return { ...DEFAULTS, ...c, id }
  })

  const sections = Array.isArray(data?.sections) ? data.sections.filter((s) => s && typeof s.id === 'string' && typeof s.name === 'string') : null
  const schoolInfo = data?.schoolInfo && typeof data.schoolInfo === 'object' && !Array.isArray(data.schoolInfo) ? data.schoolInfo : null
  const traits = Array.isArray(data?.traits) ? data.traits.filter((t) => t && typeof t.id === 'string' && typeof t.name === 'string') : null
  return { universities, sections, schoolInfo, traits }
}
