import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import { Card, Stat, Stats, StatusPill } from '../components/ui.jsx'
import TraitsCard from '../components/TraitsCard.jsx'
import { Console } from './UniversityDetail.jsx'
import { useStore } from '../data/store.jsx'
import { DEFAULT_DOCS, STATUSES } from '../data/constants.js'
import { daysUntil, dueLabel, dueTone, fmtCad, docsProgress, fmtDate, reqSummary } from '../lib/format.js'

const withProtocol = (u) => (/^https?:\/\//i.test(u) ? u : `https://${u}`)

// One university: overview across all its saved courses, extra info, and the course list.
// Clicking a course opens that course's detail page.
export default function UniversityCourses({ name }) {
  const { unis, loading, schoolInfo, saveSchoolInfo, setSchoolTrait } = useStore()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({ location: '', website: '', notes: '' })
  const courses = unis.filter((u) => u.university === name).sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9'))

  if (loading) return <Console title="Loading…" />
  if (courses.length === 0) {
    return (
      <Console title="University not found" subtitle="It may have been deleted.">
        <Card>
          <a className="btn primary" href="#/universities">
            Back to all universities
          </a>
        </Card>
      </Console>
    )
  }

  const info = schoolInfo[name] || {}
  const rank = courses.find((c) => c.rank)?.rank
  const dated = courses.filter((c) => c.deadline)
  const upcoming = dated.filter((c) => daysUntil(c.deadline) >= 0)
  const next = (upcoming.length ? upcoming : dated)[0] // courses are sorted by deadline
  const nd = next ? daysUntil(next.deadline) : null
  const noted = courses.filter((c) => c.comments)

  const startEdit = () => {
    setDraft({ location: info.location || '', website: info.website || '', notes: info.notes || '' })
    setEditing(true)
  }
  const save = (e) => {
    e.preventDefault()
    saveSchoolInfo(name, { location: draft.location.trim(), website: draft.website.trim(), notes: draft.notes.trim() })
    setEditing(false)
  }
  const bits = [`${courses.length} ${courses.length === 1 ? 'course' : 'courses'}`, rank && `Rank ${rank}`, info.location].filter(Boolean)

  return (
    <Console title={name} subtitle={bits.join(' · ')}>
      <Card title="Overview" className="flush">
        <Stats cols={3}>
          <Stat label="Courses" value={courses.length} sub={`${courses.filter((c) => c.coop).length} with co-op`} icon="briefcase" tone="blue" />
          <Stat label="Rank" value={rank || '—'} sub="as listed in your sheet" icon="award" tone="purple" />
          <Stat label="Next deadline" value={next ? fmtDate(next.deadline) : '—'} sub={next ? dueLabel(nd) : 'No deadline set'} subTone={dueTone(nd)} icon="calendar" tone="orange" />
        </Stats>
      </Card>

      <Card title="Application Status">
        <div className="status-counts">
          {STATUSES.filter((s) => courses.some((c) => c.status === s)).map((s) => (
            <span key={s} className={`pill s-${s.toLowerCase()}`}>
              {courses.filter((c) => c.status === s).length} {s}
            </span>
          ))}
        </div>
      </Card>

      <TraitsCard scope="university" title="University traits" values={info.traits} onSet={(id, v) => setSchoolTrait(name, id, v)} />

      <Card title="Courses" className="flush">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Fees</th>
                <th>Duration</th>
                <th>Deadline</th>
                <th>App. fee</th>
                <th>Requirements</th>
                <th>Checklist</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((u) => {
                const d = daysUntil(u.deadline)
                return (
                  <tr key={u.id}>
                    <td className="uni-cell">
                      <a className="row-link cell-main" href={`#/university/${u.id}`}>
                        {u.course}
                        {u.coop && <span className="tag blue">Co-op</span>}
                      </a>
                    </td>
                    <td className="nowrap">{u.feesCad != null ? fmtCad(u.feesCad, u.feesApprox) : u.feesNote || '—'}</td>
                    <td>{u.duration || '—'}</td>
                    <td className="nowrap">
                      {fmtDate(u.deadline)}
                      {d != null && <div className={`cell-sub ${dueTone(d)}`}>{dueLabel(d)}</div>}
                    </td>
                    <td>{u.appFee || '—'}</td>
                    <td>{reqSummary(u) || '—'}</td>
                    <td className="nowrap">
                      {(() => {
                        const p = docsProgress(u, DEFAULT_DOCS)
                        return `${p.done} / ${p.total}`
                      })()}
                    </td>
                    <td>
                      <StatusPill status={u.status} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="two-col">
        <Card
          title="About"
          action={
            !editing && (
              <button className="btn ghost sm" onClick={startEdit}>
                <Icon name="edit" size={14} /> Edit
              </button>
            )
          }
        >
          {editing ? (
            <form className="about-form" onSubmit={save}>
              <label>
                Location
                <input value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} placeholder="e.g. Ottawa, ON" />
              </label>
              <label>
                Website
                <input value={draft.website} onChange={(e) => setDraft({ ...draft, website: e.target.value })} placeholder="e.g. carleton.ca" />
              </label>
              <label className="wide">
                Notes about the university
                <textarea rows={4} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
              </label>
              <div className="row-actions wide">
                <button type="button" className="btn ghost" onClick={() => setEditing(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary">
                  Save
                </button>
              </div>
            </form>
          ) : (
            <dl className="details">
              <dt>Location</dt>
              <dd>{info.location || '—'}</dd>
              <dt>Website</dt>
              <dd>
                {info.website ? (
                  <a href={withProtocol(info.website)} target="_blank" rel="noopener noreferrer" className="ext">
                    <Icon name="link" size={14} /> {info.website}
                  </a>
                ) : (
                  '—'
                )}
              </dd>
              <dt>Notes</dt>
              <dd className="notes">{info.notes || '—'}</dd>
            </dl>
          )}
        </Card>

        <Card title="Course notes">
          {noted.length === 0 ? (
            <p className="muted">No notes on any course yet.</p>
          ) : (
            <ul className="course-notes">
              {noted.map((c) => (
                <li key={c.id}>
                  <a className="row-link" href={`#/university/${c.id}`}>
                    <strong>{c.course}:</strong>
                  </a>{' '}
                  {c.comments}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </Console>
  )
}
