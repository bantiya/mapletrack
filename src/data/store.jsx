import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { clearCreds, remote, remoteEnabled } from './remote.js'
import { makeBackup } from '../lib/backup.js'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

const ACT_KEY = 'maple.activity.v1'
const loadActivity = () => {
  try {
    return JSON.parse(localStorage.getItem(ACT_KEY)) || []
  } catch {
    return []
  }
}
const SEC_KEY = 'maple.sections.v1'
const loadSections = () => {
  try {
    return JSON.parse(localStorage.getItem(SEC_KEY)) || []
  } catch {
    return []
  }
}
const INFO_KEY = 'maple.schoolinfo.v1'
const loadInfo = () => {
  try {
    return JSON.parse(localStorage.getItem(INFO_KEY)) || {}
  } catch {
    return {}
  }
}
const TRAIT_KEY = 'maple.traits.v1'
const loadTraits = () => {
  try {
    return JSON.parse(localStorage.getItem(TRAIT_KEY)) || []
  } catch {
    return []
  }
}
const snapshot = (unis, sections, schoolInfo, traits) => JSON.stringify([unis, sections, schoolInfo, traits])
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)

export function StoreProvider({ children }) {
  const [unis, setUnis] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activity, setActivity] = useState(loadActivity)
  const [sections, setSections] = useState(loadSections)
  // Traits are custom fields: { id, name, scope: 'university' | 'course', type: 'yesno' | 'text' | 'number' | 'choice', options: [], column: bool }.
  // Values live on the course (`traits`) or in schoolInfo[universityName].traits.
  const [traits, setTraits] = useState(loadTraits)
  const [schoolInfo, setSchoolInfo] = useState(loadInfo) // per-university extras: { [name]: { location, website, notes } }

  // ---------- Google Sheets sync (only when SHEET_URL is set) ----------
  // sync.status: 'off' | 'loading' | 'synced' | 'pending' (changes waiting) | 'saving' | 'error'
  const [sync, setSync] = useState({ status: remoteEnabled ? 'loading' : 'off', last: null, message: '' })
  const [syncTick, setSyncTick] = useState(0)
  const loadedRef = useRef(!remoteEnabled) // true once the sheet has been read; until then nothing is pushed
  const versionRef = useRef(0)
  const syncedRef = useRef('') // snapshot of what the sheet is known to contain
  const savingRef = useRef(false)
  const resaveRef = useRef(false)
  const timerRef = useRef(null)
  const stateRef = useRef({})
  stateRef.current = { unis, sections, schoolInfo, traits }

  const applyRemote = (data) => {
    const u = data.universities || []
    const sec = data.sections || []
    const info = data.schoolInfo || {}
    const tr = data.traits || []
    syncedRef.current = snapshot(u, sec, info, tr)
    api.replaceAll(u)
    setUnis(u)
    saveSections(sec)
    setSchoolInfo(info)
    try {
      localStorage.setItem(INFO_KEY, JSON.stringify(info))
    } catch {
      /* ignore */
    }
    saveTraits(tr)
  }

  const failed = (e) => {
    if (e.code === 'unauthorized') {
      clearCreds() // password changed in the script: go back to the sign-in screen
      window.location.reload()
      return
    }
    setSync((s) => ({ ...s, status: 'error', message: e.message || 'Could not reach Google Sheets.' }))
    setTimeout(() => setSyncTick((t) => t + 1), 15000) // try again
  }

  // Reads the sheet. initial=true on first load; otherwise it is a refresh and only applies when the sheet changed.
  const pull = async ({ initial = false, force = false } = {}) => {
    if (initial) setSync((s) => ({ ...s, status: 'loading' }))
    try {
      const res = await remote.load()
      const changed = res.version !== versionRef.current
      versionRef.current = res.version
      if (res.initialized && (initial || force || changed)) applyRemote(res.data)
      else if (!res.initialized) syncedRef.current = '' // empty sheet: the next save uploads what this browser has
      loadedRef.current = true
      setSync({ status: 'synced', last: Date.now(), message: '' })
      setSyncTick((t) => t + 1)
      return true
    } catch (e) {
      loadedRef.current = loadedRef.current && !initial
      failed(e)
      return false
    }
  }

  const push = async () => {
    if (savingRef.current) {
      resaveRef.current = true
      return
    }
    savingRef.current = true
    const { unis: u, sections: sec, schoolInfo: info, traits: tr } = stateRef.current
    const snap = snapshot(u, sec, info, tr)
    setSync((s) => ({ ...s, status: 'saving' }))
    try {
      const res = await remote.save({ universities: u, sections: sec, schoolInfo: info, traits: tr }, versionRef.current)
      if (res.ok) {
        versionRef.current = res.version
        syncedRef.current = snap
        setSync({ status: 'synced', last: Date.now(), message: '' })
      } else {
        // Someone else saved first: show their version instead of overwriting it.
        await pull({ force: true })
        setError('Someone else changed the data at the same time, so your last change was not saved. You are now seeing the latest version.')
      }
    } catch (e) {
      failed(e)
    } finally {
      savingRef.current = false
      if (resaveRef.current) {
        resaveRef.current = false
        setSyncTick((t) => t + 1)
      }
    }
  }

  useEffect(() => {
    api
      .list()
      .then(setUnis)
      .catch(() => setError('Could not load your universities.'))
      .then(() => (remoteEnabled ? pull({ initial: true }) : null))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Save shortly after the last change.
  useEffect(() => {
    if (!remoteEnabled || !loadedRef.current) return undefined
    if (snapshot(unis, sections, schoolInfo, traits) === syncedRef.current) return undefined
    setSync((s) => (s.status === 'saving' ? s : { ...s, status: 'pending' }))
    timerRef.current = setTimeout(push, 1000)
    return () => clearTimeout(timerRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unis, sections, schoolInfo, traits, syncTick])

  // Pick up other people's changes when you come back to the tab, and every couple of minutes.
  useEffect(() => {
    if (!remoteEnabled) return undefined
    const refresh = () => {
      const idle = loadedRef.current && !savingRef.current && snapshot(stateRef.current.unis, stateRef.current.sections, stateRef.current.schoolInfo, stateRef.current.traits) === syncedRef.current
      if (idle && document.visibilityState === 'visible') pull()
    }
    const id = setInterval(refresh, 120000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', refresh)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Warn before closing the tab with changes that have not reached the sheet.
  useEffect(() => {
    if (sync.status !== 'pending' && sync.status !== 'saving') return undefined
    const warn = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [sync.status])

  const syncNow = () => (loadedRef.current ? push() : pull({ initial: true, force: true }))

  const log = useCallback((text, kind = 'edit') => {
    setActivity((a) => {
      const next = [{ id: uid(), text, kind, at: Date.now() }, ...a].slice(0, 25)
      try {
        localStorage.setItem(ACT_KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  const add = async (data) => {
    const rec = { ...data, id: uid() }
    setUnis((l) => [...l, rec])
    try {
      await api.create(rec)
    } catch {
      setUnis((l) => l.filter((x) => x.id !== rec.id))
      setError('Could not save the new university.')
      return null
    }
    log(`Added ${rec.university}`, 'add')
    return rec.id
  }

  const update = async (id, patch) => {
    const prev = unis.find((u) => u.id === id)
    if (!prev) return
    const next = { ...prev, ...patch }
    setUnis((l) => l.map((u) => (u.id === id ? next : u)))
    try {
      await api.update(next)
    } catch {
      setUnis((l) => l.map((u) => (u.id === id ? prev : u)))
      setError('Could not save your changes.')
      return
    }
    const statusChanged = patch.status && patch.status !== prev.status
    log(statusChanged ? `${next.university}: status → ${patch.status}` : `Updated ${next.university}`, statusChanged ? 'status' : 'edit')
  }

  const remove = async (id) => {
    const prev = unis.find((u) => u.id === id)
    if (!prev) return
    setUnis((l) => l.filter((u) => u.id !== id))
    try {
      await api.remove(id)
    } catch {
      setUnis((l) => [...l, prev])
      setError('Could not delete.')
      return
    }
    log(`Removed ${prev.university}`, 'remove')
  }

  const saveSections = (next) => {
    setSections(next)
    try {
      localStorage.setItem(SEC_KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }
  const addSection = (name) => {
    const id = uid()
    saveSections([...sections, { id, name: name.trim() }])
    return id
  }
  const renameSection = (id, name) => saveSections(sections.map((x) => (x.id === id ? { ...x, name: name.trim() } : x)))
  // Universities in the section stay in Interested; they just lose the section tag.
  const removeSection = async (id) => {
    saveSections(sections.filter((x) => x.id !== id))
    for (const u of unis.filter((x) => x.section === id)) await update(u.id, { section: '' })
  }

  const saveSchoolInfo = (name, patch) =>
    setSchoolInfo((m) => {
      const next = { ...m, [name]: { ...m[name], ...patch } }
      try {
        localStorage.setItem(INFO_KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })

  const saveTraits = (next) => {
    setTraits(next)
    try {
      localStorage.setItem(TRAIT_KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }
  const addTrait = (t) => saveTraits([...traits, { options: [], column: false, ...t, id: uid(), name: t.name.trim() }])
  const updateTrait = (id, patch) => saveTraits(traits.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  const removeTrait = async (id) => {
    const t = traits.find((x) => x.id === id)
    saveTraits(traits.filter((x) => x.id !== id))
    if (t?.scope === 'university') {
      setSchoolInfo((m) => {
        const next = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v?.traits ? { ...v, traits: Object.fromEntries(Object.entries(v.traits).filter(([tid]) => tid !== id)) } : v]))
        try {
          localStorage.setItem(INFO_KEY, JSON.stringify(next))
        } catch {
          /* ignore */
        }
        return next
      })
    } else {
      for (const u of unis.filter((x) => x.traits && id in x.traits)) {
        const { [id]: _drop, ...rest } = u.traits
        await update(u.id, { traits: rest })
      }
    }
  }
  const setCourseTrait = (course, traitId, value) => update(course.id, { traits: { ...(course.traits || {}), [traitId]: value } })
  const setSchoolTrait = (name, traitId, value) => saveSchoolInfo(name, { traits: { ...(schoolInfo[name]?.traits || {}), [traitId]: value } })

  const reset = async () => {
    setUnis(await api.reset())
    log('Reset to starting data', 'edit')
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(makeBackup({ unis, sections, schoolInfo, traits }), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `maple-track-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  // parsed = result of parseBackup. 'replace' swaps everything in the file in; 'merge' adds new courses and overwrites ones with the same id.
  const importBackup = async (parsed, mode) => {
    const byId = new Map(mode === 'merge' ? unis.map((u) => [u.id, u]) : [])
    parsed.universities.forEach((u) => byId.set(u.id, u))
    const list = [...byId.values()]
    try {
      await api.replaceAll(list)
    } catch {
      setError('Could not save the imported data.')
      return false
    }
    setUnis(list)
    if (parsed.sections) {
      const secs = mode === 'merge' ? [...sections.filter((x) => !parsed.sections.some((y) => y.id === x.id)), ...parsed.sections] : parsed.sections
      saveSections(secs)
    }
    if (parsed.schoolInfo) {
      const info = mode === 'merge' ? { ...schoolInfo, ...parsed.schoolInfo } : parsed.schoolInfo
      setSchoolInfo(info)
      try {
        localStorage.setItem(INFO_KEY, JSON.stringify(info))
      } catch {
        /* ignore */
      }
    }
    if (parsed.traits) saveTraits(mode === 'merge' ? [...traits.filter((x) => !parsed.traits.some((y) => y.id === x.id)), ...parsed.traits] : parsed.traits)
    log(`Imported backup (${parsed.universities.length} courses, ${mode})`, 'edit')
    return true
  }

  return (
    <Ctx.Provider value={{ unis, loading, error, setError, activity, sync, syncNow, schoolInfo, saveSchoolInfo, traits, addTrait, updateTrait, removeTrait, setCourseTrait, setSchoolTrait, sections, addSection, renameSection, removeSection, add, update, remove, reset, exportJson, importBackup }}>
      {children}
    </Ctx.Provider>
  )
}
