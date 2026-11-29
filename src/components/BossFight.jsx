import { useEffect, useRef, useState } from 'react'
import { renderMarkdown } from '../markdown'

const MAX_HEARTS = 5

function sample(arr, n) {
  const a = [...arr]
  const out = []
  while (a.length && out.length < n) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0])
  return out
}

// Multiple-choice options: the real answer + up to 3 other answers as distractors
// (preferring the same category), then shuffled.
function buildChoices(q, bank) {
  const others = bank.filter((x) => x.id !== q.id && x.answer)
  const sameCat = others.filter((x) => x.category === q.category)
  const pool = sameCat.length >= 3 ? sameCat : others
  const distractors = sample(pool, 3).map((x) => x.answer)
  const choices = [{ text: q.answer, correct: true }, ...distractors.map((t) => ({ text: t, correct: false }))]
  return sample(choices, choices.length)
}

export default function BossFight({ initialQueue, bank, onGrade, onExit }) {
  const [queue, setQueue] = useState(initialQueue)
  const [index, setIndex] = useState(0)
  const [choices, setChoices] = useState([])
  const [phase, setPhase] = useState('answering') // 'answering' | 'result'
  const [picked, setPicked] = useState(null)
  const [hearts, setHearts] = useState(MAX_HEARTS)
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [cleared, setCleared] = useState(0)
  const [stats, setStats] = useState({ correct: 0, wrong: 0 })
  const [fx, setFx] = useState('') // 'hit' | 'hurt' | ''
  const [dmg, setDmg] = useState(null)
  const [ending, setEnding] = useState(null) // 'win' | 'lose' | null

  const uniqueTotal = useRef(new Set(initialQueue.map((q) => q.id)).size).current
  const requeued = useRef(new Set())
  const timers = useRef([])
  const q = queue[index]

  // fresh choices whenever the current card changes
  useEffect(() => {
    if (q) {
      setChoices(buildChoices(q, bank))
      setPhase('answering')
      setPicked(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, q?.id])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const after = (ms, fn) => timers.current.push(setTimeout(fn, ms))

  const bossPct = Math.max(0, Math.round(100 * (1 - cleared / uniqueTotal)))

  function choose(i) {
    if (phase !== 'answering' || ending) return
    const correct = choices[i].correct
    setPicked(i)
    setPhase('result')

    if (correct) {
      onGrade(q, 'correct')
      const nextCombo = combo + 1
      setCombo(nextCombo)
      setBestCombo((b) => Math.max(b, nextCombo))
      setCleared((c) => c + 1)
      setStats((s) => ({ ...s, correct: s.correct + 1 }))
      setDmg(10 + (nextCombo - 1) * 5)
      setFx('hit')
      after(450, () => setFx(''))
    } else {
      onGrade(q, 'wrong')
      setCombo(0)
      setHearts((h) => h - 1)
      setStats((s) => ({ ...s, wrong: s.wrong + 1 }))
      setFx('hurt')
      after(450, () => setFx(''))
      if (!requeued.current.has(q.id)) {
        requeued.current.add(q.id)
        setQueue((prev) => [...prev, q])
      }
    }
  }

  function next() {
    if (ending) {
      onExit(summary())
      return
    }
    // lose check happens after a wrong answer drained the last heart
    if (hearts <= 0) {
      setEnding('lose')
      return
    }
    if (index + 1 >= queue.length) {
      setCleared(uniqueTotal)
      setEnding('win')
      return
    }
    setIndex(index + 1)
  }

  const summary = () => ({ ...stats, bestCombo, won: ending === 'win' })

  // keyboard: 1-4 pick, space continue
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select, [contenteditable="true"]')) return
      if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button, a')) return
      if (ending) {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onExit(summary()) }
        return
      }
      if (phase === 'answering' && /^[1-9]$/.test(e.key)) {
        const i = Number(e.key) - 1
        if (i < choices.length) choose(i)
      } else if (phase === 'result' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, ending, choices, index, hearts, combo, queue])

  if (ending) {
    const s = summary()
    return (
      <div className="boss">
        <div className={`battle-end ${ending}`}>
          <div className="end-title">{ending === 'win' ? 'BOSS DEFEATED' : 'GAME OVER'}</div>
          <div className="end-sprite">{ending === 'win' ? '🏆' : '💀'}</div>
          <div className="end-stats">
            <div>✓ {s.correct} hits · ✗ {s.wrong} misses</div>
            <div>best combo ×{s.bestCombo}</div>
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => onExit(s)}>
            CONTINUE <kbd>space</kbd>
          </button>
          <div className="end-note">your study progress was saved either way.</div>
        </div>
      </div>
    )
  }

  return (
    <div className={`boss ${fx === 'hurt' ? 'shake' : ''}`}>
      {fx === 'hurt' && <div className="flash-red" />}

      {/* boss */}
      <div className="boss-arena">
        <div className="hpbar boss-hp">
          <span className="hp-label">BOSS</span>
          <div className="hp-track"><div className="hp-fill enemy" style={{ width: bossPct + '%' }} /></div>
        </div>
        <div className={`boss-sprite ${fx === 'hit' ? 'hit' : ''}`}>
          {fx === 'hit' ? '👹' : '👺'}
          {dmg != null && fx === 'hit' && <span className="dmg-float">-{dmg}</span>}
        </div>
      </div>

      {/* hero status */}
      <div className="hero-row">
        <span className="hero-sprite">🧙</span>
        <span className="hearts">
          {Array.from({ length: MAX_HEARTS }).map((_, i) => (
            <span key={i} className={i < hearts ? 'heart' : 'heart empty'}>♥</span>
          ))}
        </span>
        {combo > 1 && <span className="combo">×{combo} COMBO</span>}
      </div>

      {/* question card */}
      <div className="card boss-card">
        <div className="card-meta">
          <span className="badge">{q.category}</span>
          <span className="badge badge-dim">{index + 1}/{queue.length}</span>
        </div>
        <div className="question" dangerouslySetInnerHTML={{ __html: renderMarkdown(q.question) }} />

        <div className="choices">
          {choices.map((c, i) => {
            let cls = 'choice'
            if (phase === 'result') {
              if (c.correct) cls += ' correct'
              else if (i === picked) cls += ' wrong'
              else cls += ' faded'
            }
            return (
              <button key={i} className={cls} onClick={() => choose(i)} disabled={phase === 'result'}>
                <span className="choice-key">{i + 1}</span>
                <span className="choice-text" dangerouslySetInnerHTML={{ __html: renderMarkdown(c.text) }} />
              </button>
            )
          })}
        </div>

        {phase === 'result' && (
          <div className="actions">
            <span className={`turn-msg ${choices[picked]?.correct ? 'ok' : 'no'}`}>
              {choices[picked]?.correct ? `✓ HIT! -${dmg}` : '✗ you took a hit'}
            </span>
            <button className="btn btn-primary" onClick={next}>
              CONTINUE <kbd>space</kbd>
            </button>
          </div>
        )}
      </div>

      <button className="btn btn-ghost boss-flee" onClick={() => onExit(summary())}>
        flee battle
      </button>
    </div>
  )
}
