import { useState } from 'react'
import { Card } from './ui.jsx'
import { DEFAULT_DOCS } from '../data/constants.js'
import { getDocs } from '../lib/format.js'

// Per-course application checklist (documents, letters, scores, fee, submission).
export default function Checklist({ course, onChange }) {
  const [text, setText] = useState('')
  const docs = getDocs(course, DEFAULT_DOCS)
  const done = docs.filter((d) => d.done).length
  const pct = docs.length ? Math.round((done / docs.length) * 100) : 0

  const toggle = (id) => onChange(docs.map((d) => (d.id === id ? { ...d, done: !d.done } : d)))
  const remove = (id) => onChange(docs.filter((d) => d.id !== id))
  const add = (e) => {
    e.preventDefault()
    const label = text.trim()
    if (!label) return
    onChange([...docs, { id: `c${Date.now().toString(36)}`, label, done: false }])
    setText('')
  }

  return (
    <Card title="Application Checklist" action={<span className="muted">{done} of {docs.length} done</span>}>
      <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist progress">
        <span style={{ width: `${pct}%` }} />
      </div>
      <ul className="checklist">
        {docs.map((d) => (
          <li key={d.id} className={d.done ? 'done' : ''}>
            <label>
              <input type="checkbox" checked={d.done} onChange={() => toggle(d.id)} />
              <span>{d.label}</span>
            </label>
            <button className="icon-btn" onClick={() => remove(d.id)} aria-label={`Remove ${d.label}`} title="Remove item">
              ✕
            </button>
          </li>
        ))}
      </ul>
      <form className="checklist-add" onSubmit={add}>
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add an item, e.g. Portfolio or Writing sample…" aria-label="New checklist item" />
        <button className="btn ghost sm" type="submit" disabled={!text.trim()}>
          Add
        </button>
      </form>
    </Card>
  )
}
