import { useState } from 'react'
import { Modal } from './ui.jsx'
import Autocomplete from './Autocomplete.jsx'
import { useStore } from '../data/store.jsx'
import { STATUSES } from '../data/constants.js'
import { ENGLISH_TESTS, GRE_OPTIONS, formatDuration, parseDuration } from '../lib/format.js'

const EMPTY = {
  university: '',
  course: '',
  rank: '',
  link: '',
  feesCad: '',
  feesApprox: false,
  feesNote: '',
  duration: '',
  deadline: '',
  appFee: '',
  comments: '',
  englishTest: '',
  englishMin: '',
  gre: '',
  minGpa: '',
  coop: false,
  status: 'Researching',
}

export default function UniversityForm({ title, initial, onSave, onClose }) {
  const [f, setF] = useState(() => ({ ...EMPTY, ...initial, feesCad: initial?.feesCad ?? '' }))
  const [err, setErr] = useState('')
  const { unis } = useStore()
  // Suggestions: existing university names, and the courses already saved for the university typed so far.
  const uniNames = [...new Set(unis.map((u) => u.university))].sort((a, b) => a.localeCompare(b))
  const match = f.university.trim().toLowerCase()
  const knownCourses = [...new Set(unis.filter((u) => u.university.toLowerCase() === match).map((u) => u.course))]
  const onUniversity = (value) => {
    const existing = unis.find((u) => u.university.toLowerCase() === value.trim().toLowerCase())
    // Picking an existing university fills in its rank (it is shared by all its courses).
    setF((s) => ({ ...s, university: existing ? existing.university : value, rank: s.rank || existing?.rank || '' }))
  }
  const [dur, setDur] = useState(() => ({ ...parseDuration(initial?.duration), touched: false })) // number(s) + Months/Years buttons
  const unsure = (patch) => setDur((d) => ({ ...d, ...patch, touched: true }))
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (!f.university.trim() || !f.course.trim()) {
      setErr('University and course are required.')
      return
    }
    await onSave({
      ...f,
      university: f.university.trim(),
      course: f.course.trim(),
      feesCad: f.feesCad === '' ? null : Number(f.feesCad),
      // Untouched values (e.g. "16-20 (internship)") are kept exactly as they were.
      duration: dur.touched ? formatDuration(dur.num, dur.unit, dur.range ? dur.max : '') : f.duration,
    })
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label className="span2">
          University *
          <Autocomplete value={f.university} onChange={(v) => onUniversity(v)} options={uniNames} label="University" autoFocus />
        </label>
        <label className="span2">
          Course *
          <Autocomplete value={f.course} onChange={(v) => setF((x) => ({ ...x, course: v }))} options={knownCourses} placeholder={knownCourses.length ? 'Pick an existing course or type a new one' : ''} label="Course" />
        </label>
        <label>
          Rank
          <input value={f.rank} onChange={set('rank')} placeholder="e.g. C-10" />
        </label>
        <label>
          Status
          <select value={f.status} onChange={set('status')}>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Fees (CAD)
          <input type="number" min="0" step="0.01" value={f.feesCad} onChange={set('feesCad')} />
        </label>
        <label className="check">
          <input type="checkbox" checked={f.feesApprox} onChange={set('feesApprox')} /> Approximate (~)
        </label>
        <div className="field-group">
          <span className="field-label">Duration</span>
          <div className="duration">
            <input type="number" min="0" step="any" value={dur.num} onChange={(e) => unsure({ num: e.target.value })} placeholder={dur.range ? 'From' : 'e.g. 16'} aria-label={dur.range ? 'Duration from' : 'Duration number'} />
            {dur.range && (
              <>
                <span className="dash">–</span>
                <input type="number" min="0" step="any" value={dur.max} onChange={(e) => unsure({ max: e.target.value })} placeholder="To" aria-label="Duration to" />
              </>
            )}
            <div className="seg" role="group" aria-label="Duration unit">
              {['months', 'years'].map((u) => (
                <button type="button" key={u} className={dur.unit === u ? 'on' : ''} aria-pressed={dur.unit === u} onClick={() => unsure({ unit: u })}>
                  {u === 'months' ? 'Months' : 'Years'}
                </button>
              ))}
            </div>
          </div>
          <label className="check est">
            <input type="checkbox" checked={dur.range} onChange={(e) => unsure({ range: e.target.checked })} /> Not sure — enter an estimate (e.g. 1–2 years)
          </label>
          {!dur.touched && f.duration && !/^\d+(\.\d+)?(-\d+(\.\d+)?)?\s*(year|month)s?$/i.test(f.duration) && (
            <span className="hint">Currently “{f.duration}” — change anything here to replace it.</span>
          )}
        </div>
        <label>
          Deadline
          <input type="date" value={f.deadline} onChange={set('deadline')} />
        </label>
        <label>
          Application fee
          <input value={f.appFee} onChange={set('appFee')} placeholder="e.g. $168.25" />
        </label>
        <label className="check">
          <input type="checkbox" checked={f.coop} onChange={set('coop')} /> Co-op available
        </label>
        <p className="form-section span2">Admission requirements</p>
        <label>
          English test
          <select value={f.englishTest} onChange={set('englishTest')}>
            <option value="">Not listed</option>
            {ENGLISH_TESTS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Minimum English score
          <input value={f.englishMin} onChange={set('englishMin')} placeholder="e.g. 6.5 or 90" disabled={!f.englishTest || f.englishTest === 'Not required'} />
        </label>
        <label>
          GRE
          <select value={f.gre} onChange={set('gre')}>
            <option value="">Not listed</option>
            {GRE_OPTIONS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Minimum GPA
          <input value={f.minGpa} onChange={set('minGpa')} placeholder="e.g. 3.0 or B+" />
        </label>
        <label className="span2">
          Program link
          <input type="url" value={f.link} onChange={set('link')} placeholder="https://…" />
        </label>
        <label className="span2">
          Comments
          <textarea rows="3" value={f.comments} onChange={set('comments')} />
        </label>
        {err && <p className="form-err span2">{err}</p>}
        <div className="form-actions span2">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn primary">
            Save
          </button>
        </div>
      </form>
    </Modal>
  )
}
