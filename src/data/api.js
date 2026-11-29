// The ONLY file that knows where data lives.
// Step 1: browser localStorage (temporary).
// Step 2: swap these four functions to call the Google Sheet (Apps Script) — nothing else changes.
import { SEED } from './seed.js'

const KEY = 'maple.universities.v1'

const read = () => {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
const write = (list) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* storage unavailable (private mode, quota) – app still works for this session */
  }
}

async function list() {
  const saved = read()
  if (saved) return saved
  write(SEED)
  return SEED
}
async function create(u) {
  write([...(await list()), u])
}
async function update(u) {
  write((await list()).map((x) => (x.id === u.id ? u : x)))
}
async function remove(id) {
  write((await list()).filter((x) => x.id !== id))
}
async function replaceAll(list) {
  write(list)
  return list
}
async function reset() {
  write(SEED)
  return SEED
}

export const api = { list, create, update, remove, replaceAll, reset }
