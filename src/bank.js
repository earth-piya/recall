// ============================================================================
// Question bank store.
//
// The static file (src/data/questions.js) is only a SEED. The live, editable
// bank lives in localStorage so it can be authored in-app. Question ids are
// stable, so per-user progress (keyed by id) survives edits to a question.
// ============================================================================
import { questions as seed } from './data/questions'

const KEY = 'recall.bank'
const DELETED_KEY = 'recall.deletedSeedIds'

function loadDeleted() {
  try {
    return JSON.parse(localStorage.getItem(DELETED_KEY)) || []
  } catch {
    return []
  }
}

export function loadBank() {
  let stored = null
  try {
    stored = JSON.parse(localStorage.getItem(KEY))
  } catch {
    /* fall through to seed */
  }
  if (!Array.isArray(stored)) return resetBank()

  // Seed cards added after this browser's first run get merged in, unless the user deleted them.
  const have = new Set(stored.map((q) => q.id))
  const deleted = new Set(loadDeleted())
  const added = seed.filter((q) => !have.has(q.id) && !deleted.has(q.id)).map((q) => ({ ...q }))
  if (!added.length) return stored
  const merged = [...stored, ...added]
  saveBank(merged)
  return merged
}

export function rememberDeleted(id) {
  if (!seed.some((q) => q.id === id)) return
  const deleted = loadDeleted()
  if (!deleted.includes(id)) localStorage.setItem(DELETED_KEY, JSON.stringify([...deleted, id]))
}

export function saveBank(list) {
  localStorage.setItem(KEY, JSON.stringify(list))
}

// Re-seed the bank from the static file (handy for demos / starting over).
export function resetBank() {
  const initial = seed.map((q) => ({ ...q }))
  localStorage.removeItem(DELETED_KEY)
  localStorage.setItem(KEY, JSON.stringify(initial))
  return initial
}

export function newId() {
  return 'q_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7)
}

export function categoriesOf(bank) {
  return [...new Set(bank.map((q) => q.category).filter(Boolean))].sort()
}
