import { useState } from 'react'
import { Card } from '../components/ui.jsx'
import { useStore } from '../data/store.jsx'

// Which courses are in list A, which in list B, and which in both. A "list" is Interested or any section.
export default function Compare() {
  const { unis, sections, loading } = useStore()
  const options = [{ id: 'interested', name: 'Interested' }, ...sections]
  const [a, setA] = useState('interested')
  const [b, setB] = useState(() => sections[0]?.id || '')

  const nameOf = (id) => options.find((o) => o.id === id)?.name || ''
  const inList = (u, id) => u.interested && (id === 'interested' || u.section === id)
  const cmp = (x, y) => x.university.localeCompare(y.university) || x.course.localeCompare(y.course)

  const listA = unis.filter((u) => inList(u, a))
  const listB = b ? unis.filter((u) => inList(u, b)) : []
  const idsA = new Set(listA.map((u) => u.id))
  const idsB = new Set(listB.map((u) => u.id))

  // One row per course: in both lists first, then only A, then only B.
  const rank = (u) => (idsA.has(u.id) && idsB.has(u.id) ? 0 : idsA.has(u.id) ? 1 : 2)
  const rows = [...new Map([...listA, ...listB].map((u) => [u.id, u])).values()].sort((x, y) => rank(x) - rank(y) || cmp(x, y))
  const both = rows.filter((u) => rank(u) === 0).length
  const onlyA = rows.filter((u) => rank(u) === 1).length
  const onlyB = rows.filter((u) => rank(u) === 2).length

  const cell = (u, present) =>
    present ? (
      <a className="row-link" href={`#/university/${u.id}`}>
        <strong>{u.university}</strong>
        <span className="cell-sub">{u.course}</span>
      </a>
    ) : (
      <span className="absent">—</span>
    )

  return (
    <>
      <h1 className="page-title">Compare</h1>

      <Card title="Choose two lists">
        <div className="compare-lists">
          <div className="compare-col">
            <label className="field-label" htmlFor="cmp-a">
              List A
            </label>
            <select
              id="cmp-a"
              className="field"
              value={a}
              onChange={(e) => {
                setA(e.target.value)
                if (e.target.value === b) setB('')
              }}
            >
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <span className="vs">vs</span>
          <div className="compare-col">
            <label className="field-label" htmlFor="cmp-b">
              List B
            </label>
            <select id="cmp-b" className="field" value={b} onChange={(e) => setB(e.target.value)}>
              <option value="">Choose a list…</option>
              {options
                .filter((o) => o.id !== a)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
        {sections.length === 0 && <p className="muted compare-note">Create a section with “+ Add section” in the sidebar to compare it against Interested.</p>}
      </Card>

      {b && !loading && (
        <Card className="flush">
          <p className="compare-tally">
            <span className="t both">{both} in both</span>
            <span className="t a">{onlyA} only in {nameOf(a)}</span>
            <span className="t b">{onlyB} only in {nameOf(b)}</span>
          </p>
          {rows.length === 0 ? (
            <p className="muted compare-empty">Both lists are empty.</p>
          ) : (
            <table className="table presence">
              <thead>
                <tr>
                  <th className="a">{nameOf(a)} ({listA.length})</th>
                  <th className="b">{nameOf(b)} ({listB.length})</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id} className={rank(u) === 0 ? 'shared' : ''}>
                    <td>{cell(u, idsA.has(u.id))}</td>
                    <td>{cell(u, idsB.has(u.id))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}
    </>
  )
}
