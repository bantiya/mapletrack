import { SHEET_URL } from './config.js'

// Talks to the Google Apps Script web app in apps-script/Code.gs.
// Sent as text/plain so the browser makes a simple request (no CORS preflight, which Apps Script can't answer).
export const remoteEnabled = !!SHEET_URL

const CRED_KEY = 'maple.cred.v1'

export const getCreds = () => {
  try {
    return JSON.parse(sessionStorage.getItem(CRED_KEY) || localStorage.getItem(CRED_KEY) || 'null')
  } catch {
    return null
  }
}
export const setCreds = (creds, remember) => {
  try {
    ;(remember ? localStorage : sessionStorage).setItem(CRED_KEY, JSON.stringify(creds))
  } catch {
    /* storage blocked: signed in for this page view only */
  }
}
export const clearCreds = () => {
  try {
    sessionStorage.removeItem(CRED_KEY)
    localStorage.removeItem(CRED_KEY)
  } catch {
    /* ignore */
  }
}

export class RemoteError extends Error {
  constructor(code, message) {
    super(message || code)
    this.code = code
  }
}

async function call(action, extra = {}, creds = getCreds()) {
  let res
  try {
    res = await fetch(SHEET_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, username: creds?.username, password: creds?.password, ...extra }),
    })
  } catch {
    throw new RemoteError('offline', 'Could not reach Google Sheets.')
  }
  if (!res.ok) throw new RemoteError('network', `Google Sheets answered ${res.status}.`)
  let body
  try {
    body = await res.json()
  } catch {
    throw new RemoteError('bad_response', 'Google Sheets sent an unexpected answer. Check the web app URL and deployment.')
  }
  return body
}

export const remote = {
  // Resolves true/false for good/bad credentials; throws on network problems.
  async login(username, password) {
    const body = await call('login', {}, { username, password })
    if (body.ok) return true
    if (body.error === 'unauthorized') return false
    throw new RemoteError(body.error || 'login_failed', body.message)
  },
  async load() {
    const body = await call('load')
    if (!body.ok) throw new RemoteError(body.error, body.message)
    return body
  },
  // Returns { ok:true, version } or { ok:false, error:'conflict', version }.
  async save(data, baseVersion) {
    const body = await call('save', { data, baseVersion })
    if (!body.ok && body.error !== 'conflict') throw new RemoteError(body.error, body.message)
    return body
  },
}
