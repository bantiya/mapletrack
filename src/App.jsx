import { useState } from 'react'
import Icon, { Logo } from './components/Icon.jsx'
import { Modal } from './components/ui.jsx'
import UniversityForm from './components/UniversityForm.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Compare from './pages/Compare.jsx'
import Universities from './pages/Universities.jsx'
import UniversityCourses from './pages/UniversityCourses.jsx'
import UniversityDetail from './pages/UniversityDetail.jsx'
import Settings from './pages/Settings.jsx'
import { useStore } from './data/store.jsx'
import { useAuth } from './data/auth.jsx'
import { APP_NAME } from './data/constants.js'
import { go, useRoute } from './lib/router.js'

const NAV = [
  { path: '/', label: 'Dashboard', icon: 'grid' },
  { path: '/universities', label: 'Universities', icon: 'landmark', sub: { path: '/interested', label: 'Interested', icon: 'award' } },
  { path: '/compare', label: 'Compare', icon: 'columns' },
  { path: '/settings', label: 'Settings', icon: 'sliders' },
]

export default function App() {
  const route = useRoute()
  const { logout } = useAuth()
  const { add, error, setError, unis, sections, addSection, renameSection, removeSection, sync } = useStore()
  const [renaming, setRenaming] = useState(null) // { id, name }
  const [newSection, setNewSection] = useState(null) // null = closed, string = name being typed
  const [delSection, setDelSection] = useState(null)
  const interestedCount = new Set(unis.filter((u) => u.interested).map((u) => u.university)).size
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)

  const school = route.match(/^\/school\/(.+)$/)
  if (school) return <UniversityCourses name={decodeURIComponent(school[1])} />

  // University detail uses its own dark-header layout
  const detail = route.match(/^\/university\/(.+)$/)
  if (detail) return <UniversityDetail key={detail[1]} id={decodeURIComponent(detail[1])} />

  const openAdd = () => setAdding(true)
  const onSearch = (v) => {
    setQuery(v)
    if (route !== '/universities' && route !== '/interested' && !route.startsWith('/section/')) go('/universities')
  }

  let page
  if (route === '/universities') page = <Universities key="all" query={query} setQuery={setQuery} />
  else if (route === '/compare') page = <Compare />
  else if (route === '/interested') page = <Universities key="interested" mode="interested" query={query} setQuery={setQuery} />
  else if (route.startsWith('/section/')) {
    const sec = sections.find((x) => x.id === route.slice(9))
    page = sec ? <Universities key={sec.id} mode="section" section={sec} query={query} setQuery={setQuery} /> : <Universities key="interested" mode="interested" query={query} setQuery={setQuery} />
  } else if (route === '/settings') page = <Settings />
  else page = <Dashboard onAdd={openAdd} />

  return (
    <div className="shell">
      <aside className="sidebar">
        <a href="#/" className="brand">
          <Logo />
          <span>{APP_NAME}</span>
        </a>
        <nav>
          {NAV.map((n) => (
            <div key={n.path} className="nav-group">
              <a href={`#${n.path}`} className={`nav-item ${route === n.path ? 'active' : ''}`}>
                <Icon name={n.icon} size={16} />
                <span>{n.label}</span>
                {route !== n.path && <Icon name="chevron" size={14} />}
              </a>
              {n.sub && (
                <a href={`#${n.sub.path}`} className={`nav-item nav-sub ${route === n.sub.path ? 'active' : ''}`}>
                  <Icon name={n.sub.icon} size={14} />
                  <span>{n.sub.label}</span>
                  <em className="nav-count">{interestedCount}</em>
                </a>
              )}
              {n.sub && (
                <div className="nav-sections">
                  {sections.map((sec) => {
                    const cnt = new Set(unis.filter((u) => u.interested && u.section === sec.id).map((u) => u.university)).size
                    if (renaming?.id === sec.id)
                      return (
                        <input
                          key={sec.id}
                          className="field sm nav-input"
                          autoFocus
                          value={renaming.name}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => setRenaming({ id: sec.id, name: e.target.value })}
                          onBlur={() => setRenaming(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') setRenaming(null)
                            if (e.key === 'Enter' && renaming.name.trim()) {
                              renameSection(sec.id, renaming.name)
                              setRenaming(null)
                            }
                          }}
                          aria-label={`Rename section ${sec.name}`}
                        />
                      )
                    return (
                      <div key={sec.id} className={`nav-item nav-sub2 ${route === `/section/${sec.id}` ? 'active' : ''}`}>
                        <a href={`#/section/${sec.id}`}>
                          <span>{sec.name}</span>
                          <em className="nav-count">{cnt}</em>
                        </a>
                        <button className="icon-btn" onClick={() => setRenaming({ id: sec.id, name: sec.name })} aria-label={`Rename section ${sec.name}`} title="Rename section">
                          <Icon name="edit" size={12} />
                        </button>
                        <button className="icon-btn" onClick={() => setDelSection(sec)} aria-label={`Delete section ${sec.name}`} title="Delete section">
                          ✕
                        </button>
                      </div>
                    )
                  })}
                  {newSection === null ? (
                    <button className="nav-add" onClick={() => setNewSection('')}>
                      + Add section
                    </button>
                  ) : (
                    <input
                      className="field sm nav-input"
                      autoFocus
                      placeholder="Section name…"
                      value={newSection}
                      onChange={(e) => setNewSection(e.target.value)}
                      onBlur={() => setNewSection(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setNewSection(null)
                        if (e.key === 'Enter' && newSection.trim()) {
                          const id = addSection(newSection)
                          setNewSection(null)
                          go(`/section/${id}`)
                        }
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </nav>
        <button className="logout" onClick={logout}>
          <Icon name="back" size={16} /> Log out
        </button>
      </aside>

      <div className="main">
        <header className="topbar">
          <nav className="mobile-nav">
            {NAV.flatMap((n) => [n, ...(n.sub ? [n.sub] : [])]).map((n) => (
              <a key={n.path} href={`#${n.path}`} className={route === n.path ? 'active' : ''}>
                {n.label}
              </a>
            ))}
          </nav>
          <label className="search">
            <Icon name="search" size={16} />
            <input placeholder="Search anything…" value={query} onChange={(e) => onSearch(e.target.value)} />
          </label>
          {sync.status !== 'off' && (
            <span className={`sync-badge s-${sync.status}`} title={sync.message || ''}>
              {{ loading: 'Loading from Google Sheets…', synced: 'Saved to Google Sheets', pending: 'Unsaved changes…', saving: 'Saving…', error: 'Not synced — retrying' }[sync.status]}
            </span>
          )}
          <div className="topbar-actions">
            <button className="btn primary" onClick={openAdd}>
              + Add university
            </button>
            <button className="btn ghost" onClick={logout}>
              Log out
            </button>
          </div>
        </header>

        {error && (
          <div className="banner" role="alert">
            {error}
            <button className="icon-btn" onClick={() => setError('')} aria-label="Dismiss">
              ✕
            </button>
          </div>
        )}

        <div className="content">{page}</div>
      </div>

      {delSection && (
        <Modal title="Delete section?" onClose={() => setDelSection(null)}>
          <p className="confirm-text">
            Delete the section <strong>{delSection.name}</strong>? Its universities stay in your Interested list.
          </p>
          <div className="row-actions">
            <button className="btn ghost" onClick={() => setDelSection(null)}>
              Cancel
            </button>
            <button
              className="btn danger"
              onClick={async () => {
                const sec = delSection
                setDelSection(null)
                if (route === `/section/${sec.id}`) go('/interested')
                await removeSection(sec.id)
              }}
            >
              Delete
            </button>
          </div>
        </Modal>
      )}

      {adding && (
        <UniversityForm
          title="Add university"
          onClose={() => setAdding(false)}
          onSave={async (data) => {
            const id = await add(data)
            setAdding(false)
            if (id) go(`/university/${id}`)
          }}
        />
      )}
    </div>
  )
}
