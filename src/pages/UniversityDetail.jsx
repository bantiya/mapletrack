import { useState } from 'react'
import { Card, Stat, Stats } from '../components/ui.jsx'
import Icon, { Logo } from '../components/Icon.jsx'
import Checklist from '../components/Checklist.jsx'
import TraitsCard from '../components/TraitsCard.jsx'
import UniversityForm from '../components/UniversityForm.jsx'
import { useStore } from '../data/store.jsx'
import { useAuth } from '../data/auth.jsx'
import { APP_NAME, STATUSES } from '../data/constants.js'
import { daysUntil, dueLabel, dueTone, fmtCad, fmtDate } from '../lib/format.js'
import { go } from '../lib/router.js'

// Dark-header "console" layout, modelled on the URT Console reference.
export function Console({ title, titleHref, subtitle, children }) {
  const { logout } = useAuth()
  return (
    <div className="console">
      <header className="console-head">
        <div className="console-bar">
          <a href="#/" className="brand">
            <Logo light />
            <span>{APP_NAME}</span>
          </a>
          <nav className="console-nav">
            <a href="#/">Dashboard</a>
            <a href="#/universities" className="active">
              Universities
            </a>
            <a href="#/settings">Settings</a>
            <button className="logout-btn" onClick={logout}>
              Log out
            </button>
          </nav>
        </div>
        <a href="#/universities" className="back">
          <Icon name="back" size={14} /> All universities
        </a>
        <h1>
          {titleHref ? (
            <a className="title-link" href={titleHref}>
              {title}
            </a>
          ) : (
            title
          )}
        </h1>
        {subtitle && <p>{subtitle}</p>}
      </header>
      <main className="console-body">{children}</main>
    </div>
  )
}

export default function UniversityDetail({ id }) {
  const { unis, loading, update, remove, setCourseTrait } = useStore()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [noteDraft, setNoteDraft] = useState(null) // null = not editing notes
  const u = unis.find((x) => x.id === id)

  if (loading) return <Console title="Loading…" />
  if (!u) {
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

  const d = daysUntil(u.deadline)
  const onDelete = async () => {
    await remove(u.id)
    go('/universities')
  }

  return (
    <Console title={u.university} titleHref={`#/school/${encodeURIComponent(u.university)}`} subtitle={u.course}>
      <Card title="Overview" className="flush">
        <Stats>
          <Stat label="Rank" value={u.rank || '—'} sub="as listed in your sheet" icon="award" tone="blue" />
          <Stat label="Fees" value={u.feesCad != null ? fmtCad(u.feesCad, u.feesApprox).replace('CAD ', '') : '—'} sub={u.feesCad != null ? 'CAD' : u.feesNote} icon="dollar" tone="green" />
          <Stat label="Duration" value={u.duration || '—'} sub={u.coop ? 'Co-op available' : 'No co-op listed'} icon="clock" tone="purple" />
          <Stat label="Deadline" value={fmtDate(u.deadline)} sub={dueLabel(d)} subTone={dueTone(d)} icon="calendar" tone="orange" />
        </Stats>
      </Card>

      <Card title="Application Status">
        <div className="steps">
          {STATUSES.map((s) => (
            <button key={s} className={`step s-${s.toLowerCase()} ${u.status === s ? 'on' : ''}`} onClick={() => update(u.id, { status: s })}>
              {s}
            </button>
          ))}
        </div>
      </Card>

      <Checklist course={u} onChange={(docs) => update(u.id, { docs })} />

      <TraitsCard scope="course" title="Course traits" values={u.traits} onSet={(id, v) => setCourseTrait(u, id, v)} />

      <div className="two-col">
        <Card
          title="Program Details"
          action={
            <button className="btn ghost sm" onClick={() => setEditing(true)}>
              <Icon name="edit" size={14} /> Edit
            </button>
          }
        >
          <dl className="details">
            <dt>Course</dt>
            <dd>{u.course}</dd>
            <dt>Duration</dt>
            <dd>{u.duration || '—'}</dd>
            <dt>Co-op</dt>
            <dd>{u.coop ? 'Available' : 'Not listed'}</dd>
            <dt>English test</dt>
            <dd>{u.englishTest ? `${u.englishTest}${u.englishMin ? ` — min ${u.englishMin}` : ''}` : '—'}</dd>
            <dt>GRE</dt>
            <dd>{u.gre || '—'}</dd>
            <dt>Minimum GPA</dt>
            <dd>{u.minGpa || '—'}</dd>
            <dt>Application fee</dt>
            <dd>{u.appFee || '—'}</dd>
            <dt>Program page</dt>
            <dd>
              {u.link ? (
                <a href={u.link} target="_blank" rel="noopener noreferrer" className="ext">
                  <Icon name="link" size={14} /> Open program page
                </a>
              ) : (
                '—'
              )}
            </dd>
          </dl>
        </Card>

        <Card
          title="Notes"
          action={
            noteDraft === null && (
              <button className="btn ghost sm" onClick={() => setNoteDraft(u.comments || '')}>
                <Icon name="edit" size={14} /> {u.comments ? 'Edit' : 'Add'}
              </button>
            )
          }
        >
          {noteDraft !== null ? (
            <form
              className="note-form"
              onSubmit={async (e) => {
                e.preventDefault()
                const text = noteDraft.trim()
                setNoteDraft(null)
                if (text !== (u.comments || '')) await update(u.id, { comments: text })
              }}
            >
              <textarea autoFocus rows={5} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Add notes about this course…" aria-label="Notes" />
              <div className="row-actions">
                <button type="button" className="btn ghost sm" onClick={() => setNoteDraft(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary sm">
                  Save
                </button>
              </div>
            </form>
          ) : (
            <p className={u.comments ? 'notes' : 'muted'}>{u.comments || 'No notes yet. Click Add to write some.'}</p>
          )}
          <div className="danger-zone">
            {confirming ? (
              <>
                <span>Delete this university?</span>
                <button className="btn danger sm" onClick={onDelete}>
                  Yes, delete
                </button>
                <button className="btn ghost sm" onClick={() => setConfirming(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button className="btn ghost sm danger-text" onClick={() => setConfirming(true)}>
                <Icon name="trash" size={14} /> Delete
              </button>
            )}
          </div>
        </Card>
      </div>

      {editing && (
        <UniversityForm
          title={`Edit ${u.university}`}
          initial={u}
          onClose={() => setEditing(false)}
          onSave={async (data) => {
            await update(u.id, data)
            setEditing(false)
          }}
        />
      )}
    </Console>
  )
}
