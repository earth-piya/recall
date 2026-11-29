import { useEffect, useMemo, useRef, useState } from 'react'
import { loadBank, saveBank, resetBank, categoriesOf, rememberDeleted } from './bank'
import { getUserId, loadProgress, saveProgress, resetProgress } from './storage'
import { schedule, newProgress, isDue } from './srs'
import { computeStats } from './stats'
import StudyCard from './components/StudyCard'
import ManageQuestions from './components/ManageQuestions'
import BossFight from './components/BossFight'

const SESSION_CAP = 20 // soft cap on items per session
const SELECTED_KEY = 'recall.selectedCategories'

function loadSelected() {
  try {
    const v = JSON.parse(localStorage.getItem(SELECTED_KEY))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

function rankFor(progress) {
  if (!progress) return 1 // new
  if (progress.lastResult === 'wrong') return 0 // reinforce failures first
  return 2
}

function buildQueue(pool, progressMap) {
  const now = new Date()
  const due = pool.filter((q) => isDue(progressMap[q.id], now))
  due.sort((a, b) => {
    const r = rankFor(progressMap[a.id]) - rankFor(progressMap[b.id])
    if (r !== 0) return r
    const da = progressMap[a.id] ? new Date(progressMap[a.id].dueAt).getTime() : 0
    const db = progressMap[b.id] ? new Date(progressMap[b.id].dueAt).getTime() : 0
    return da - db
  })
  return due.slice(0, SESSION_CAP)
}

export default function App() {
  const userId = useMemo(() => getUserId(), [])
  const progressRef = useRef(loadProgress(userId))

  const [bank, setBank] = useState(loadBank)
  const [screen, setScreen] = useState('setup') // 'setup' | 'studying' | 'done' | 'manage'
  const [selected, setSelected] = useState(loadSelected)
  const [queue, setQueue] = useState([])
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [feedback, setFeedback] = useState(null) // { result, intervalDays } | null
  const [stats, setStats] = useState({ correct: 0, wrong: 0 })
  const requeued = useRef(new Set())

  const categories = useMemo(() => categoriesOf(bank), [bank])
  const activeCats = useMemo(() => selected.filter((c) => categories.includes(c)), [selected, categories])
  const pool = useMemo(() => bank.filter((q) => activeCats.includes(q.category)), [bank, activeCats])
  const dash = useMemo(
    () => computeStats(progressRef.current, pool.length ? pool : bank),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [screen, pool, bank],
  )
  const countsByCat = useMemo(() => {
    const now = new Date()
    const out = {}
    for (const q of bank) {
      const c = (out[q.category] ||= { total: 0, due: 0 })
      c.total++
      if (isDue(progressRef.current[q.id], now)) c.due++
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, bank])
  const dueInSelection = activeCats.reduce((n, c) => n + (countsByCat[c]?.due || 0), 0)

  function updateSelected(next) {
    setSelected(next)
    try {
      localStorage.setItem(SELECTED_KEY, JSON.stringify(next))
    } catch {
      /* selection just won't be remembered */
    }
  }

  function toggleCategory(c) {
    updateSelected(activeCats.includes(c) ? activeCats.filter((x) => x !== c) : [...activeCats, c])
  }

  function startSession(mode = 'classic') {
    const q = buildQueue(pool, progressRef.current)
    requeued.current = new Set()
    setQueue(q)
    setIndex(0)
    setRevealed(false)
    setFeedback(null)
    setStats({ correct: 0, wrong: 0 })
    if (!q.length) setScreen('done')
    else setScreen(mode === 'boss' ? 'boss' : 'studying')
  }

  // Shared SRS write — used by both classic grading and boss fight.
  function recordResult(question, result) {
    const prev = progressRef.current[question.id] || newProgress()
    const next = schedule(prev, result)
    progressRef.current = { ...progressRef.current, [question.id]: next }
    saveProgress(userId, progressRef.current)
    return next
  }

  function grade(result) {
    const q = queue[index]
    const next = recordResult(q, result)
    setStats((s) => ({
      correct: s.correct + (result === 'correct' ? 1 : 0),
      wrong: s.wrong + (result === 'wrong' ? 1 : 0),
    }))
    setFeedback({ result, intervalDays: next.intervalDays })
  }

  function continueNext() {
    const q = queue[index]
    let nextQueue = queue
    if (feedback?.result === 'wrong' && !requeued.current.has(q.id)) {
      requeued.current.add(q.id)
      nextQueue = [...queue, q]
      setQueue(nextQueue)
    }
    setFeedback(null)
    setRevealed(false)
    if (index + 1 >= nextQueue.length) setScreen('done')
    else setIndex(index + 1)
  }

  function handleResetProgress() {
    resetProgress(userId)
    progressRef.current = {}
    setScreen('setup')
  }

  // ---- question authoring ----
  function saveQuestion(q) {
    setBank((prev) => {
      const exists = prev.some((x) => x.id === q.id)
      const nextBank = exists ? prev.map((x) => (x.id === q.id ? q : x)) : [...prev, q]
      saveBank(nextBank)
      return nextBank
    })
  }

  function deleteQuestion(id) {
    setBank((prev) => {
      const nextBank = prev.filter((x) => x.id !== id)
      saveBank(nextBank)
      return nextBank
    })
    if (progressRef.current[id]) {
      const { [id]: _drop, ...rest } = progressRef.current
      progressRef.current = rest
      saveProgress(userId, rest)
    }
    rememberDeleted(id)
  }

  function restoreDefaults() {
    setBank(resetBank())
  }

  // Keyboard: space reveals / continues, 1 = missed, 2 = got it.
  useEffect(() => {
    if (screen !== 'studying') return
    const onKey = (e) => {
      // Let focused controls keep their normal keyboard behavior.
      if (e.target.closest('input, textarea, select, [contenteditable="true"]')) return
      if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button, a')) return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (feedback) continueNext()
        else if (!revealed) setRevealed(true)
      } else if (revealed && !feedback && e.key === '1') {
        grade('wrong')
      } else if (revealed && !feedback && e.key === '2') {
        grade('correct')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, revealed, feedback, index, queue])

  if (screen === 'boss') {
    return (
      <div className="app">
        <header className="topbar">
          <div className="brand">Recall</div>
          <div className="user">
            <span className="user-id">⚔ boss fight</span>
          </div>
        </header>
        <main className="main">
          <BossFight
            initialQueue={queue}
            bank={bank}
            onGrade={recordResult}
            onExit={() => setScreen('setup')}
          />
        </main>
      </div>
    )
  }

  if (screen === 'manage') {
    return (
      <div className="app">
        <header className="topbar">
          <div className="brand">Recall</div>
          <div className="user">
            <span className="user-id">{userId}</span>
          </div>
        </header>
        <main className="main">
          <ManageQuestions
            bank={bank}
            onSave={saveQuestion}
            onDelete={deleteQuestion}
            onResetDefaults={restoreDefaults}
            onBack={() => setScreen('setup')}
          />
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">Recall</div>
        <div className="user">
          <button className="btn btn-ghost" onClick={() => setScreen('manage')}>
            manage questions
          </button>
          <span className="user-id">{userId}</span>
          <button className="btn btn-ghost" onClick={handleResetProgress} title="Wipe this user's progress">
            reset progress
          </button>
        </div>
      </header>

      <main className="main">
        {screen === 'setup' && (
          <div className="panel">
            <h1>Study session</h1>
            <p className="muted">
              Active recall + spaced repetition. Answer from memory, then grade yourself honestly —
              questions you miss come back sooner, ones you know come back later.
            </p>

            <div className="statgrid">
              <div className="stat"><b>{dash.due}</b><span>due</span></div>
              <div className="stat"><b>{dash.learned}</b><span>learned</span></div>
              <div className="stat"><b>{dash.seen}</b><span>seen</span></div>
              <div className="stat"><b>{dash.total}</b><span>total</span></div>
              <div className="stat"><b>{dash.streak}🔥</b><span>day streak</span></div>
            </div>

            <div className="field">
              <div className="topics-head">
                <span>Topics</span>
                <div className="topics-actions">
                  <button className="btn btn-ghost" onClick={() => updateSelected(categories)}>
                    all
                  </button>
                  <button className="btn btn-ghost" onClick={() => updateSelected([])}>
                    none
                  </button>
                </div>
              </div>
              <div className="topic-chips">
                {categories.map((c) => (
                  <button
                    key={c}
                    className={`topic-chip${activeCats.includes(c) ? ' on' : ''}`}
                    onClick={() => toggleCategory(c)}
                    aria-pressed={activeCats.includes(c)}
                  >
                    {c} <em>{countsByCat[c]?.due || 0}/{countsByCat[c]?.total || 0}</em>
                  </button>
                ))}
              </div>
            </div>

            <div className="due-line">
              {activeCats.length === 0 ? (
                'Pick one or more topics to study. Numbers show due / total.'
              ) : (
                <>
                  <b>{dueInSelection}</b> question(s) due in {activeCats.length} topic(s).
                </>
              )}
            </div>

            <div className="mode-buttons">
              <button
                className="btn btn-primary btn-lg"
                onClick={() => startSession('classic')}
                disabled={dueInSelection === 0}
              >
                {activeCats.length === 0
                  ? 'Pick a topic first'
                  : dueInSelection === 0
                    ? 'Nothing due right now'
                    : 'Start session'}
              </button>
              <button
                className="btn btn-wrong btn-lg"
                onClick={() => startSession('boss')}
                disabled={dueInSelection === 0}
              >
                ⚔ Boss fight
              </button>
            </div>
          </div>
        )}

        {screen === 'studying' && queue[index] && (
          <div className="study">
            <div className="progress-line">
              <span>
                {index + 1} / {queue.length}
              </span>
              <span className="score">
                <span className="ok">✓ {stats.correct}</span>
                <span className="no">✗ {stats.wrong}</span>
              </span>
            </div>
            <StudyCard
              question={queue[index]}
              revealed={revealed}
              feedback={feedback}
              onReveal={() => setRevealed(true)}
              onGrade={grade}
              onContinue={continueNext}
            />
          </div>
        )}

        {screen === 'done' && (
          <div className="panel">
            <h1>Session complete</h1>
            {queue.length === 0 ? (
              <p className="muted">Nothing was due. Come back later, or pick another topic.</p>
            ) : (
              <p className="muted">
                You reviewed {stats.correct + stats.wrong} card(s):{' '}
                <b className="ok">{stats.correct} correct</b>, <b className="no">{stats.wrong} missed</b>.
              </p>
            )}
            <button className="btn btn-primary btn-lg" onClick={() => setScreen('setup')}>
              Back to start
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
