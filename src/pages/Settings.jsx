import { useRef, useState } from 'react'
import { Card, Modal } from '../components/ui.jsx'
import { useStore } from '../data/store.jsx'
import { parseBackup } from '../lib/backup.js'
import { TRAIT_TYPES, relTime } from '../lib/format.js'
import { remoteEnabled } from '../data/remote.js'

export default function Settings() {
  const { exportJson, importBackup, reset, unis, traits, addTrait, updateTrait, removeTrait, sync, syncNow } = useStore()
  const [draft, setDraft] = useState({ name: '', scope: 'university', type: 'yesno', options: '' })
  const [delTrait, setDelTrait] = useState(null)
  const submitTrait = (e) => {
    e.preventDefault()
    const name = draft.name.trim()
    if (!name) return
    const options = draft.type === 'choice' ? draft.options.split(',').map((o) => o.trim()).filter(Boolean) : []
    if (draft.type === 'choice' && options.length < 2) return
    addTrait({ name, scope: draft.scope, type: draft.type, options })
    setDraft({ ...draft, name: '', options: '' })
  }
  const [confirming, setConfirming] = useState(false)
  const fileRef = useRef(null)
  const [incoming, setIncoming] = useState(null) // parsed backup waiting for Merge / Replace
  const [importErr, setImportErr] = useState('')
  const [done, setDone] = useState('')

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // lets the same file be chosen again
    if (!file) return
    setImportErr('')
    setDone('')
    try {
      setIncoming(parseBackup(await file.text()))
    } catch (err) {
      setImportErr(err.message)
    }
  }
  const runImport = async (mode) => {
    const parsed = incoming
    setIncoming(null)
    if (await importBackup(parsed, mode)) setDone(`Imported ${parsed.universities.length} courses (${mode === 'merge' ? 'merged with' : 'replaced'} your data).`)
  }

  return (
    <>
      <h1 className="page-title">Settings</h1>

      <Card title="Data source">
        {remoteEnabled ? (
          <p>
            Connected to <strong>Google Sheets</strong>. Everyone who signs in sees the same data, and changes are saved to the sheet a moment after you make them.
            {sync.last && <span className="muted"> Last synced {relTime(sync.last)}.</span>}
            {sync.status === 'error' && <span className="form-err"> {sync.message}</span>}
          </p>
        ) : (
          <p>
            Your data is saved in <strong>this browser only</strong>. To share it between devices, connect a Google Sheet: follow <code>apps-script/README.md</code>, then paste the web app URL into <code>src/data/config.js</code>.
          </p>
        )}
        <div className="row-actions">
          {remoteEnabled && (
            <button className="btn ghost" onClick={syncNow} disabled={sync.status === 'saving' || sync.status === 'loading'}>
              Sync now
            </button>
          )}
          <button className="btn ghost" onClick={exportJson}>
            Download backup (.json)
          </button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>
            Import backup…
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} aria-label="Backup file" />
        </div>
        {importErr && <p className="form-err">{importErr}</p>}
        {done && <p className="muted">{done}</p>}
      </Card>

      <Card title="Traits">
        <p className="muted">
          Custom fields you can fill in for every university or every course, like “Scholarship” or “Campus visit”. A new trait appears everywhere straight away, with the value “Not set” until you pick one.
        </p>
        {traits.length > 0 && (
          <table className="table traits-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Applies to</th>
                <th>Type</th>
                <th>Show in table</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {traits.map((t) => (
                <tr key={t.id}>
                  <td>
                    <input className="field sm" defaultValue={t.name} aria-label={`Rename ${t.name}`} onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== t.name && updateTrait(t.id, { name: e.target.value.trim() })} />
                  </td>
                  <td>{t.scope === 'university' ? 'University' : 'Course'}</td>
                  <td>
                    {TRAIT_TYPES.find((x) => x.id === t.type)?.label}
                    {t.type === 'choice' && <div className="cell-sub">{(t.options || []).join(', ')}</div>}
                  </td>
                  <td>
                    <input type="checkbox" checked={!!t.column} onChange={(e) => updateTrait(t.id, { column: e.target.checked })} aria-label={`Show ${t.name} as a column`} />
                  </td>
                  <td>
                    <button className="icon-btn danger-text" onClick={() => setDelTrait(t)} aria-label={`Delete trait ${t.name}`} title="Delete trait">
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <form className="trait-form" onSubmit={submitTrait}>
          <input className="field" placeholder="New trait, e.g. Scholarship" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Trait name" />
          <select className="field" value={draft.scope} onChange={(e) => setDraft({ ...draft, scope: e.target.value })} aria-label="Applies to">
            <option value="university">For each university</option>
            <option value="course">For each course</option>
          </select>
          <select className="field" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })} aria-label="Type">
            {TRAIT_TYPES.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
          {draft.type === 'choice' && <input className="field" placeholder="Options, comma separated" value={draft.options} onChange={(e) => setDraft({ ...draft, options: e.target.value })} aria-label="Dropdown options" />}
          <button className="btn primary" type="submit" disabled={!draft.name.trim() || (draft.type === 'choice' && draft.options.split(',').filter((o) => o.trim()).length < 2)}>
            Add trait
          </button>
        </form>
      </Card>

      <Card title="Reset">
        <p className="muted">Replace everything with the starting data from your spreadsheet screenshot. Your edits will be lost.</p>
        {confirming ? (
          <div className="row-actions">
            <button
              className="btn danger"
              onClick={async () => {
                await reset()
                setConfirming(false)
              }}
            >
              Yes, reset
            </button>
            <button className="btn ghost" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="btn ghost danger-text" onClick={() => setConfirming(true)}>
            Reset to starting data
          </button>
        )}
      </Card>

      {delTrait && (
        <Modal title="Delete trait?" onClose={() => setDelTrait(null)}>
          <p className="confirm-text">
            Delete <strong>{delTrait.name}</strong>? Every value you entered for it will be removed. This can’t be undone.
          </p>
          <div className="row-actions">
            <button className="btn ghost" onClick={() => setDelTrait(null)}>
              Cancel
            </button>
            <button
              className="btn danger"
              onClick={async () => {
                const t = delTrait
                setDelTrait(null)
                await removeTrait(t.id)
              }}
            >
              Delete
            </button>
          </div>
        </Modal>
      )}

      {incoming && (
        <Modal title="Import backup" onClose={() => setIncoming(null)}>
          <p className="confirm-text">
            This file has <strong>{incoming.universities.length}</strong> courses
            {incoming.sections ? <> and <strong>{incoming.sections.length}</strong> sections</> : null}. You currently have <strong>{unis.length}</strong> courses.
          </p>
          <p className="confirm-text muted">
            <strong>Merge</strong> adds new courses and updates ones with the same ID, keeping everything else. <strong>Replace</strong> swaps your data for the file's — anything not in the file is lost.
          </p>
          <div className="row-actions">
            <button className="btn ghost" onClick={() => setIncoming(null)}>
              Cancel
            </button>
            <button className="btn danger" onClick={() => runImport('replace')}>
              Replace
            </button>
            <button className="btn primary" onClick={() => runImport('merge')}>
              Merge
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
