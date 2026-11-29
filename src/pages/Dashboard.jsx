import { Card, Stat, Stats } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import { useStore } from '../data/store.jsx'
import { DONE_STATUSES, STATUSES } from '../data/constants.js'
import { daysUntil, dueLabel, dueTone, fmtDate, relTime } from '../lib/format.js'
import { go } from '../lib/router.js'

export default function Dashboard({ onAdd }) {
  const { unis, activity, exportJson } = useStore()

  const upcoming = unis
    .filter((u) => u.deadline && daysUntil(u.deadline) >= 0 && !DONE_STATUSES.includes(u.status))
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
  const count = (s) => unis.filter((u) => u.status === s).length

  return (
    <>
      <h1 className="page-title">Dashboard</h1>

      <Card title="Application Pipeline" className="flush">
        <Stats cols={5}>
          {STATUSES.filter((s) => s !== 'Rejected').map((s) => (
            <Stat key={s} label={s} value={count(s)} sub={count(s) === 1 ? 'program' : 'programs'} icon={s === 'Admitted' ? 'award' : s === 'Applied' ? 'check' : s === 'Applying' ? 'file' : s === 'Shortlisted' ? 'trend' : 'search'} tone={s === 'Admitted' || s === 'Applied' ? 'green' : s === 'Applying' ? 'orange' : s === 'Shortlisted' ? 'purple' : 'blue'} />
          ))}
        </Stats>
      </Card>

      <Card title="Quick Actions" className="flush">
        <div className="actions">
          <button className="action" onClick={onAdd}>
            <span className="stat-ico purple"><Icon name="plus" size={16} /></span> Add University
          </button>
          <button className="action" onClick={() => go('/universities')}>
            <span className="stat-ico blue"><Icon name="landmark" size={16} /></span> Browse Universities
          </button>
          <button className="action" onClick={exportJson}>
            <span className="stat-ico green"><Icon name="download" size={16} /></span> Export Backup
          </button>
          <button className="action" onClick={() => go('/settings')}>
            <span className="stat-ico orange"><Icon name="sheet" size={16} /></span> Google Sheet Sync
          </button>
        </div>
      </Card>

      <div className="two-col">
        <Card title="Upcoming Deadlines">
          {upcoming.length === 0 && <p className="muted">No upcoming deadlines.</p>}
          <ul className="feed">
            {upcoming.slice(0, 6).map((u) => {
              const d = daysUntil(u.deadline)
              return (
                <li key={u.id}>
                  <a href={`#/university/${u.id}`} className="feed-row">
                    <span className={`dot ${dueTone(d)}`} />
                    <span className="feed-main">
                      <strong>{u.university}</strong>
                      <small>{fmtDate(u.deadline)}</small>
                    </span>
                    <span className={`tag ${dueTone(d)}`}>{dueLabel(d)}</span>
                  </a>
                </li>
              )
            })}
          </ul>
        </Card>

        <Card title="Recent Activity">
          {activity.length === 0 && <p className="muted">Changes you make will show up here.</p>}
          <ul className="feed">
            {activity.slice(0, 6).map((a) => (
              <li key={a.id} className="feed-row">
                <span className={`dot ${a.kind === 'add' ? 'green' : a.kind === 'status' ? 'purple' : a.kind === 'remove' ? 'red' : 'blue'}`} />
                <span className="feed-main">
                  <strong>{a.text}</strong>
                  <small>{relTime(a.at)}</small>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
