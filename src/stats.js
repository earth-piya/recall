// Derived, per-user study stats for the dashboard strip.
// Computed from the user's progress map + the static question bank.

const LEARNED_INTERVAL_DAYS = 7 // an item is "learned" once its interval reaches a week

export function computeStats(progressMap, questions, now = new Date()) {
  let due = 0
  let learned = 0
  let seen = 0

  for (const q of questions) {
    const p = progressMap[q.id]
    if (!p) {
      due++ // never seen -> due
      continue
    }
    seen++
    if (new Date(p.dueAt).getTime() <= now.getTime()) due++
    if ((p.intervalDays || 0) >= LEARNED_INTERVAL_DAYS) learned++
  }

  // Day streak: consecutive calendar days (ending today or yesterday) with any review.
  const days = new Set()
  for (const id in progressMap) {
    for (const h of progressMap[id].history || []) days.add(h.at.slice(0, 10))
  }
  const iso = (d) => d.toISOString().slice(0, 10)
  let streak = 0
  const cursor = new Date(now)
  if (!days.has(iso(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
    if (!days.has(iso(cursor))) {
      return { due, learned, seen, total: questions.length, streak: 0 }
    }
  }
  while (days.has(iso(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }

  return { due, learned, seen, total: questions.length, streak }
}
