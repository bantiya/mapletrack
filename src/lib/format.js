const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const parts = (iso) => iso.split('-').map(Number)

export const fmtDate = (iso) => {
  if (!iso) return '—'
  const [y, m, d] = parts(iso)
  return `${MONTHS[m - 1]} ${d}, ${y}`
}

export const fmtShort = (iso) => {
  if (!iso) return '—'
  const [, m, d] = parts(iso)
  return `${MONTHS[m - 1]} ${d}`
}

export const daysUntil = (iso) => {
  if (!iso) return null
  const [y, m, d] = parts(iso)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((new Date(y, m - 1, d) - today) / 86400000)
}

export const dueLabel = (d) => {
  if (d == null) return ''
  if (d < 0) return `${-d} days ago`
  if (d === 0) return 'today'
  if (d === 1) return 'tomorrow'
  return `in ${d} days`
}

// colour for how urgent a deadline is
export const dueTone = (d) => {
  if (d == null || d < 0) return 'muted'
  if (d <= 30) return 'red'
  if (d <= 60) return 'orange'
  return 'green'
}

export const fmtNum = (n) => Number(n).toLocaleString('en-CA', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })

export const fmtCad = (n, approx) => (n == null || n === '' ? '—' : `${approx ? '~' : ''}CAD $${fmtNum(n)}`)

// "C-17/26" -> 17, "C-3: I-44" -> 3. Used for sorting.
export const rankNum = (r) => {
  const m = String(r || '').match(/\d+/)
  return m ? Number(m[0]) : Infinity
}

export const relTime = (ts) => {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} hour${h > 1 ? 's' : ''} ago`
  const d = Math.floor(h / 24)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

// "16 months" -> 16, "2 years" -> 24, "1-2 years" -> 12 (first number), "16-20 (internship)" -> 16. Used for sorting.
export const durationMonths = (d) => {
  const m = String(d || '').match(/\d+(\.\d+)?/)
  if (!m) return Infinity
  return Number(m[0]) * (/y(ea)?r/i.test(d) ? 12 : 1)
}

// Splits a stored duration for the form. "16 months" -> exact, "1-2 years" -> range, anything else keeps its first number.
export const parseDuration = (d) => {
  const s = String(d || '').trim()
  const unit = /y(ea)?r/i.test(s) ? 'years' : 'months'
  const one = s.match(/^(\d+(?:\.\d+)?)\s*(years?|yrs?|months?|mos?)$/i)
  if (one) return { num: one[1], max: '', unit, range: false }
  const two = s.match(/^(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*(years?|yrs?|months?|mos?)$/i)
  if (two) return { num: two[1], max: two[2], unit, range: true }
  const loose = s.match(/\d+(?:\.\d+)?/)
  return { num: loose ? loose[0] : '', max: '', unit, range: /\d\s*(-|–|to)\s*\d/.test(s) }
}

// 16,'' ,months -> "16 months"; 1,2,years -> "1-2 years"
export const formatDuration = (num, unit, max = '') => {
  const a = Number(num)
  if (!num || !Number.isFinite(a) || a <= 0) return ''
  const b = Number(max)
  if (max && Number.isFinite(b) && b > a) return `${a}-${b} ${unit}`
  return `${a} ${a === 1 ? unit.replace(/s$/, '') : unit}`
}

export const ENGLISH_TESTS = ['IELTS', 'TOEFL', 'Duolingo', 'Any accepted', 'Not required']
export const GRE_OPTIONS = ['Required', 'Optional', 'Not required']

// "IELTS 6.5 · GRE optional · GPA 3.0" — only what is filled in; '' when nothing is.
export const reqSummary = (u) =>
  [
    u.englishTest && `${u.englishTest}${u.englishMin ? ` ${u.englishMin}` : ''}`,
    u.gre && `GRE ${u.gre.toLowerCase()}`,
    u.minGpa && `GPA ${u.minGpa}`,
  ]
    .filter(Boolean)
    .join(' · ')

// A course's checklist: its own list if it has one, otherwise the default template (not saved until first change).
export const getDocs = (u, template) => u.docs ?? template.map((label, i) => ({ id: `d${i}`, label, done: false }))
export const docsProgress = (u, template) => {
  const docs = getDocs(u, template)
  return { done: docs.filter((d) => d.done).length, total: docs.length }
}

export const TRAIT_TYPES = [
  { id: 'yesno', label: 'Yes / No' },
  { id: 'choice', label: 'Dropdown (your options)' },
  { id: 'text', label: 'Text' },
  { id: 'number', label: 'Number' },
]
// Value shown in read-only places; '—' when not set.
export const traitText = (t, v) => (v === undefined || v === null || v === '' ? '—' : String(v))
