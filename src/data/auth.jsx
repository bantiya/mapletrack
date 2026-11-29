import { createContext, useContext, useState } from 'react'
import Login from '../components/Login.jsx'
import { clearCreds, getCreds, remote, remoteEnabled, setCreds } from './remote.js'

// Two modes:
//  - Google Sheets connected (SHEET_URL set): the username and password are checked by the Apps Script, so they are
//    not in this app's code. Everyone who signs in sees the same sheet.
//  - Not connected: a DUMMY local login whose credentials are in this file. It keeps casual visitors out; it is not real security.
const LOCAL = { username: 'vishal', password: 'vishal' }
const KEY = 'maple.auth.v1'

const Ctx = createContext({ logout: () => {} })
export const useAuth = () => useContext(Ctx)

const localSignedIn = () => {
  try {
    return sessionStorage.getItem(KEY) === '1' || localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function AuthGate({ children }) {
  const [ok, setOk] = useState(() => (remoteEnabled ? !!getCreds() : localSignedIn()))

  // Resolves true on success, or an error message to show.
  const login = async (username, password, remember) => {
    if (remoteEnabled) {
      try {
        if (!(await remote.login(username.trim(), password))) return 'Incorrect username or password.'
      } catch (e) {
        return e.message || 'Could not sign in. Try again.'
      }
      setCreds({ username: username.trim(), password }, remember)
    } else {
      if (username.trim().toLowerCase() !== LOCAL.username || password !== LOCAL.password) return 'Incorrect username or password.'
      try {
        ;(remember ? localStorage : sessionStorage).setItem(KEY, '1')
      } catch {
        /* storage blocked: stays signed in for this page view only */
      }
    }
    setOk(true)
    return true
  }
  const logout = () => {
    try {
      sessionStorage.removeItem(KEY)
      localStorage.removeItem(KEY)
    } catch {
      /* ignore */
    }
    clearCreds()
    setOk(false)
  }

  if (!ok) return <Login onLogin={login} />
  return <Ctx.Provider value={{ logout }}>{children}</Ctx.Provider>
}
