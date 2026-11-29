import { useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { Card, Modal, StatusPill } from '../components/ui.jsx'
import { useStore } from '../data/store.jsx'
import { STATUSES } from '../data/constants.js'
import { daysUntil, dueLabel, dueTone, durationMonths, fmtCad, fmtDate, rankNum, traitText } from '../lib/format.js'

const COLUMNS = [
  { key: 'pick', label: '', nosort: true },
  { key: 'srno', label: 'Sr. No.', nosort: true },
  { key: 'university', label: 'University' },
  { key: 'rank', label: 'Rank' },
  { key: 'course', label: 'Course', nosort: true },
  { key: 'fees', label: 'Fees' },
  { key: 'duration', label: 'Duration' },
  { key: 'deadline', label: 'Deadline' },
  { key: 'appFee', label: 'App. fee', nosort: true },
  { key: 'status', label: 'Status' },
]

// Missing values (Infinity) always sort last, whichever direction is chosen.
const GET = {
  university: (u) => u.university.toLowerCase(),
  rank: (u) => rankNum(u.rank),
  fees: (u) => u.feesCad ?? Infinity,
  duration: (u) => durationMonths(u.duration),
  deadline: (u) => u.deadline || Infinity,
  status: (u) => STATUSES.indexOf(u.status),
}

export default function Universities({ query, setQuery, mode = 'all', section = null }) {
  const { unis: allUnis, loading, update, remove, sections, traits, schoolInfo } = useStore()
  const [deleting, setDeleting] = useState(null) // course awaiting permanent-delete confirmation (Universities page)
  const traitCols = traits.filter((t) => t.column)
  const [selected, setSelected] = useState([]) // course ids ticked on the Interested page
  const [assigning, setAssigning] = useState(null) // { id }: dialog open, chosen destination section
  const interestedView = mode !== 'all' // Interested page or one of its sections: shows the trash button
  const sectionView = mode === 'section'
  const lead = mode !== 'section' // radio column: Universities page (add to Interested) and Interested page (add to section)
  const traitColumns = traitCols.map((t) => ({ key: `trait:${t.id}`, label: t.name, nosort: true }))
  const columns = [...(interestedView && !lead ? COLUMNS.slice(1) : COLUMNS), ...traitColumns, { key: 'trash', label: '', nosort: true }] // trash goes last
  const unis = useMemo(
    () => (mode === 'all' ? allUnis : allUnis.filter((u) => u.interested && (!sectionView || u.section === section?.id))),
    [allUnis, mode, sectionView, section],
  )
  const [pending, setPending] = useState(null) // { u, value, scope }: course awaiting add/remove confirmation
  const [status, setStatus] = useState('All')
  const [coop, setCoop] = useState('All')
  const [sort, setSort] = useState({ key: 'deadline', dir: 1 })

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const get = GET[sort.key]
    return unis
      .filter((u) => status === 'All' || u.status === status)
      .filter((u) => coop === 'All' || (coop === 'Co-op' ? u.coop : !u.coop))
      .filter((u) => !q || `${u.university} ${u.course} ${u.comments}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const x = get(a)
        const y = get(b)
        const xm = x === Infinity
        const ym = y === Infinity
        if (xm || ym) return xm === ym ? 0 : xm ? 1 : -1
        return (x < y ? -1 : x > y ? 1 : 0) * sort.dir
      })
  }, [unis, query, status, coop, sort])

  // One group per university (in order of first appearance), holding all its courses.
  const groups = useMemo(() => {
    const m = new Map()
    rows.forEach((u) => {
      if (!m.has(u.university)) m.set(u.university, { name: u.university, items: [] })
      m.get(u.university).items.push(u)
    })
    return [...m.values()]
  }, [rows])

  // Courses of a university with several courses are labelled with the course too.
  const lbl = (u) => (allUnis.filter((x) => x.university === u.university).length > 1 ? `${u.university} — ${u.course}` : u.university)
  const byId = (id) => allUnis.find((x) => x.id === id)

  // Sequential on purpose: each update read-modify-writes storage, so parallel calls would lose changes.
  const setInterested = (u, value) => update(u.id, value ? { interested: true } : { interested: false, section: '' })
  // "Add from Interested" picker (section pages only)
  const [picking, setPicking] = useState(null) // null = closed, array of selected course ids
  const candidates = useMemo(() => (sectionView ? allUnis.filter((u) => u.interested && u.section !== section?.id) : []), [allUnis, sectionView, section])

  const setSection = (u, id) => update(u.id, { section: id })

  const toggleSort = (key) => setSort((s) => (s.key === key ? { key, dir: -s.dir } : { key, dir: 1 }))

  return (
    <>
      <h1 className="page-title">{mode === 'all' ? 'Universities' : sectionView ? section?.name : 'Interested'}</h1>

      <Card className="flush">
        <div className="toolbar">
          <input className="field" placeholder="Search university, course or notes…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select className="field" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="All">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select className="field" value={coop} onChange={(e) => setCoop(e.target.value)} aria-label="Filter by co-op">
            <option value="All">Co-op: any</option>
            <option>Co-op</option>
            <option>No co-op</option>
          </select>
          <span className="count">
            {rows.length} of {unis.length}
          </span>
          {lead && selected.length > 0 && (
            <button className="btn primary sm" onClick={() => setAssigning({ id: '' })}>
              Add {selected.length} to {mode === 'all' ? '…' : 'section…'}
            </button>
          )}
          {sectionView && (
            <button className="btn primary sm" onClick={() => setPicking([])}>
              + Add from Interested
            </button>
          )}
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key} style={c.key === 'srno' ? { width: 1, whiteSpace: 'nowrap' } : undefined} className={c.nosort ? '' : 'sortable'} onClick={c.nosort ? undefined : () => toggleSort(c.key)}>
                    {c.label}
                    {sort.key === c.key && <span className="arrow">{sort.dir === 1 ? ' ▲' : ' ▼'}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((g, gi) => (
                g.items.map((u, j) => {
                  const d = daysUntil(u.deadline)
                  return (
                    <tr key={u.id} className={`${gi % 2 ? 'alt' : ''} ${j === 0 ? 'group-start' : ''}`}>
                      {lead && (
                        <td className="pick-cell" onClick={(e) => e.stopPropagation()}>
                          {mode === 'all' && u.interested ? (
                            // Saved state: already in Interested. Clicking offers to remove it.
                            <input
                              type="radio"
                              className="pick"
                              checked
                              onChange={() => {}}
                              onClick={() => setPending({ u, value: false, scope: 'interested' })}
                              aria-label={`${lbl(u)} is in Interested`}
                              title="In Interested — click to remove"
                            />
                          ) : (
                            <input
                              type="radio"
                              className={`pick ${selected.includes(u.id) ? 'pending' : ''}`}
                              checked={selected.includes(u.id)}
                              onChange={() => {}}
                              onClick={() => setSelected((sel) => (sel.includes(u.id) ? sel.filter((n) => n !== u.id) : [...sel, u.id]))}
                              aria-label={`Select ${lbl(u)}`}
                              title={mode === 'all' ? 'Select to add to Interested or a section' : 'Select to add to a section'}
                            />
                          )}
                        </td>
                      )}
                      {j === 0 && <td className="nowrap" rowSpan={g.items.length}>{gi + 1}</td>}
                      {j === 0 && (
                        <td className="uni-cell" rowSpan={g.items.length}>
                          <a className="row-link cell-main" href={`#/school/${encodeURIComponent(g.name)}`}>
                            {g.name}
                          </a>
                        </td>
                      )}
                      {j === 0 && <td className="nowrap" rowSpan={g.items.length}>{g.items[0].rank || '—'}</td>}
                      <td>
                        <a className="row-link" href={`#/university/${u.id}`}>
                          {u.course}
                        </a>
                        {u.coop && <span className="tag blue">Co-op</span>}
                        {lead && (sections.find((x) => x.id === u.section) || (mode === 'all' && u.interested)) && (
                          <div className="cell-sub">In: {sections.find((x) => x.id === u.section)?.name || 'Interested'}</div>
                        )}
                      </td>
                      <td className="nowrap">{u.feesCad != null ? fmtCad(u.feesCad, u.feesApprox) : u.feesNote || '—'}</td>
                      <td>{u.duration || '—'}</td>
                      <td className="nowrap">
                        {fmtDate(u.deadline)}
                        {d != null && <div className={`cell-sub ${dueTone(d)}`}>{dueLabel(d)}</div>}
                      </td>
                      <td>{u.appFee || '—'}</td>
                      <td>
                        <StatusPill status={u.status} />
                      </td>
                      {traitCols.map((t) =>
                        t.scope === 'course' ? (
                          <td key={t.id}>{traitText(t, u.traits?.[t.id])}</td>
                        ) : (
                          j === 0 && (
                            <td key={t.id} rowSpan={g.items.length}>
                              {traitText(t, schoolInfo[g.name]?.traits?.[t.id])}
                            </td>
                          )
                        ),
                      )}
                      <td className="pick-cell">
                        {interestedView ? (
                          <button
                            className="icon-btn danger-text"
                            onClick={() => setPending({ u, value: false, scope: sectionView ? 'section' : 'interested' })}
                            aria-label={`Remove ${lbl(u)} from ${sectionView ? section?.name : 'Interested'}`}
                            title={sectionView ? 'Remove from section' : 'Remove from Interested'}
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        ) : (
                          <button className="icon-btn danger-text" onClick={() => setDeleting(u)} aria-label={`Delete ${lbl(u)}`} title="Delete this course">
                            <Icon name="trash" size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              ))}
              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={columns.length} className="empty">
                    {interestedView && unis.length === 0
                      ? sectionView
                        ? 'Nothing here yet. Use “Add from Interested” above to fill this section.'
                        : 'Nothing here yet. Use the radio button on the Universities page to add a university.'
                      : 'No universities match these filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {assigning && (
        <Modal title={mode === 'all' ? 'Add to Interested / section' : 'Add to section'} onClose={() => setAssigning(null)}>
          <p className="confirm-text">
            {selected.length} {selected.length === 1 ? 'course' : 'courses'} to add:
          </p>
          <ul className="pick-list chosen">
            {selected.map((id) => (
              <li key={id}>
                <span>{byId(id) ? lbl(byId(id)) : id}</span>
                <button
                  className="icon-btn"
                  aria-label="Remove from this selection"
                  onClick={() => {
                    const next = selected.filter((n) => n !== id)
                    setSelected(next)
                    if (next.length === 0) setAssigning(null)
                  }}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
          {mode === 'interested' && sections.length === 0 ? (
            <p className="confirm-text muted">No sections yet. Create one with “+ Add section” in the sidebar.</p>
          ) : (
            <select className="field full" value={assigning.id} onChange={(e) => setAssigning({ id: e.target.value })} aria-label="Destination">
              <option value="">{mode === 'all' ? 'Choose a destination…' : 'Choose a section…'}</option>
              {mode === 'all' && <option value="__interested">Interested</option>}
              {sections.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          )}
          <div className="row-actions">
            <button className="btn ghost" onClick={() => setAssigning(null)}>
              Cancel
            </button>
            <button
              className="btn primary"
              disabled={!assigning.id}
              onClick={async () => {
                const { id } = assigning
                const ids = selected
                setAssigning(null)
                setSelected([])
                for (const cid of ids) {
                  const u = byId(cid)
                  if (u) await update(u.id, id === '__interested' ? { interested: true } : { interested: true, section: id })
                }
              }}
            >
              Add
            </button>
          </div>
        </Modal>
      )}

      {picking && (
        <Modal title={`Add to ${section?.name}`} onClose={() => setPicking(null)}>
          {candidates.length === 0 ? (
            <p className="confirm-text">No other Interested courses to add. Mark more on the Universities page first.</p>
          ) : (
            <ul className="pick-list">
              {candidates.map((u) => (
                <li key={u.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={picking.includes(u.id)}
                      onChange={(e) => setPicking(e.target.checked ? [...picking, u.id] : picking.filter((n) => n !== u.id))}
                    />
                    <span>{lbl(u)}</span>
                    {u.section && <em className="muted"> (moves from another section)</em>}
                  </label>
                </li>
              ))}
            </ul>
          )}
          <div className="row-actions">
            <button className="btn ghost" onClick={() => setPicking(null)}>
              Cancel
            </button>
            <button
              className="btn primary"
              disabled={picking.length === 0}
              onClick={async () => {
                const chosen = candidates.filter((u) => picking.includes(u.id))
                setPicking(null)
                for (const u of chosen) await setSection(u, section.id)
              }}
            >
              Add{picking.length ? ` (${picking.length})` : ''}
            </button>
          </div>
        </Modal>
      )}

      {deleting && (
        <Modal title="Delete course?" onClose={() => setDeleting(null)}>
          <p className="confirm-text">
            Permanently delete <strong>{lbl(deleting)}</strong>?
          </p>
          <p className="confirm-text muted">
            It will be removed everywhere (Interested, sections and Compare), along with its checklist, notes and traits. This can’t be undone. Tip: use Settings → Download backup first if you might want it back.
            {allUnis.filter((x) => x.university === deleting.university).length === 1 && ' It is the only course saved for this university, so the university will disappear too.'}
          </p>
          <div className="row-actions">
            <button className="btn ghost" onClick={() => setDeleting(null)}>
              Cancel
            </button>
            <button
              className="btn danger"
              onClick={async () => {
                const u = deleting
                setDeleting(null)
                setSelected((sel) => sel.filter((id) => id !== u.id))
                await remove(u.id)
              }}
            >
              Delete
            </button>
          </div>
        </Modal>
      )}

      {pending && (
        <Modal title={pending.value ? 'Add to Interested?' : pending.scope === 'section' ? 'Remove from section?' : 'Remove from Interested?'} onClose={() => setPending(null)}>
          <p className="confirm-text">
            {pending.value ? (
              <>
                Add <strong>{lbl(pending.u)}</strong> to your Interested list?
              </>
            ) : pending.scope === 'section' ? (
              <>
                Remove <strong>{lbl(pending.u)}</strong> from <strong>{section?.name}</strong>? It stays in your Interested list.
              </>
            ) : (
              <>
                Remove <strong>{lbl(pending.u)}</strong> from your Interested list? It stays on the Universities page and no data is deleted.
              </>
            )}
          </p>
          <div className="row-actions">
            <button className="btn ghost" onClick={() => setPending(null)}>
              Cancel
            </button>
            <button
              className={`btn ${pending.value ? 'primary' : 'danger'}`}
              onClick={async () => {
                const { u, value, scope } = pending
                setPending(null)
                if (scope === 'section') await setSection(u, '')
                else await setInterested(u, value)
              }}
            >
              {pending.value ? 'Add' : 'Remove'}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
