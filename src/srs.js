// ============================================================================
// Spaced-repetition engine (SM-2-lite).
//
// This operates on a USER's progress for a single question. Progress is the
// per-user, per-question state — NOT part of the static question bank.
//
// Behavior:
//   - answered correct repeatedly  -> interval grows -> shows up less often
//   - answered wrong               -> interval resets -> shows up more often
//   - learned items still resurface (the growing interval always comes back due)
//
// Kept behind schedule() + newProgress() so the algorithm can be swapped later.
// ============================================================================

export const SRS_CONFIG = {
  startingEase: 2.5,
  minEase: 1.3,
  maxEase: 2.7,
  easeUp: 0.05,
  easeDown: 0.2,
  firstIntervalDays: 1,
  secondIntervalDays: 3,
}

// Fresh progress for a question a user has never answered.
export function newProgress() {
  return {
    ease: SRS_CONFIG.startingEase,
    intervalDays: 0,
    reps: 0, // consecutive correct answers
    lapses: 0, // number of times answered wrong
    timesCorrect: 0,
    timesWrong: 0,
    lastResult: null, // 'correct' | 'wrong' | null
    lastReviewedAt: null,
    dueAt: new Date().toISOString(), // new items are due immediately
    history: [], // [{ at, result }]
  }
}

// Apply one review result and return the updated progress.
// result: 'correct' | 'wrong'
export function schedule(prev, result, now = new Date()) {
  const p = { ...prev, history: [...(prev.history || []), { at: now.toISOString(), result }] }

  if (result === 'correct') {
    p.ease = Math.min(SRS_CONFIG.maxEase, (prev.ease ?? SRS_CONFIG.startingEase) + SRS_CONFIG.easeUp)
    p.reps = (prev.reps || 0) + 1
    p.timesCorrect = (prev.timesCorrect || 0) + 1
    if (p.reps === 1) p.intervalDays = SRS_CONFIG.firstIntervalDays
    else if (p.reps === 2) p.intervalDays = SRS_CONFIG.secondIntervalDays
    else p.intervalDays = Math.max(1, Math.round((prev.intervalDays || 1) * p.ease))
  } else {
    p.ease = Math.max(SRS_CONFIG.minEase, (prev.ease ?? SRS_CONFIG.startingEase) - SRS_CONFIG.easeDown)
    p.reps = 0
    p.lapses = (prev.lapses || 0) + 1
    p.timesWrong = (prev.timesWrong || 0) + 1
    p.intervalDays = 0 // due again immediately (and re-queued this session)
  }

  p.lastResult = result
  p.lastReviewedAt = now.toISOString()
  const due = new Date(now)
  due.setDate(due.getDate() + p.intervalDays)
  p.dueAt = due.toISOString()
  return p
}

export function isDue(progress, now = new Date()) {
  if (!progress) return true // never seen -> due
  return new Date(progress.dueAt).getTime() <= now.getTime()
}
