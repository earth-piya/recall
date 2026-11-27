// ============================================================================
// Per-user persistence (localStorage for v1).
//
// This is the "tied to the user, not the question" half of the model:
//   - the current user id
//   - that user's progress map: { [questionId]: progress }
//
// Structured around a user id (even though v1 is a single local user) so that
// multi-user + a real backend DB is a clean, additive upgrade later.
// ============================================================================

const USER_KEY = 'recall.currentUserId'
const DEFAULT_USER = 'local-user'

export function getUserId() {
  let id = localStorage.getItem(USER_KEY)
  if (!id) {
    id = DEFAULT_USER
    localStorage.setItem(USER_KEY, id)
  }
  return id
}

function progressKey(userId) {
  return `recall.progress.${userId}`
}

// Full progress map for a user: { [questionId]: progress }
export function loadProgress(userId) {
  try {
    return JSON.parse(localStorage.getItem(progressKey(userId))) || {}
  } catch {
    return {}
  }
}

export function saveProgress(userId, progressMap) {
  localStorage.setItem(progressKey(userId), JSON.stringify(progressMap))
}

// Wipe a user's progress (handy for demos / starting over).
export function resetProgress(userId) {
  localStorage.removeItem(progressKey(userId))
}
