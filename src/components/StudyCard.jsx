import { renderMarkdown } from '../markdown'

// Presentational active-recall card. All state (revealed / feedback) is owned by
// App so keyboard shortcuts can drive the whole flow from one place.
export default function StudyCard({ question, revealed, feedback, onReveal, onGrade, onContinue }) {
  const showAnswer = revealed || feedback

  return (
    <div className="card">
      <div className="card-meta">
        <span className="badge">{question.category}</span>
        {question.difficulty && <span className="badge badge-dim">{question.difficulty}</span>}
        {question.placeholder && <span className="badge badge-warn">placeholder</span>}
      </div>

      <div className="question" dangerouslySetInnerHTML={{ __html: renderMarkdown(question.question) }} />

      {!showAnswer ? (
        <div className="prompt-hint">Try to recall the answer, then check.</div>
      ) : (
        <div className="answer">
          <div className="answer-label">Answer</div>
          <div className="answer-text" dangerouslySetInnerHTML={{ __html: renderMarkdown(question.answer) }} />
          {question.hint && (
            <div className="hint" dangerouslySetInnerHTML={{ __html: 'Hint: ' + renderMarkdown(question.hint) }} />
          )}
        </div>
      )}

      {feedback && (
        <div className={`feedback ${feedback.result}`}>
          {feedback.result === 'correct' ? '✓ Got it' : '✗ Missed'} —{' '}
          {feedback.intervalDays >= 1
            ? `next review in ${feedback.intervalDays} day${feedback.intervalDays === 1 ? '' : 's'}`
            : 'back again shortly'}
        </div>
      )}

      <div className="actions">
        {feedback ? (
          <button className="btn btn-primary" onClick={onContinue}>
            Continue <kbd>space</kbd>
          </button>
        ) : !revealed ? (
          <button className="btn btn-primary" onClick={onReveal}>
            Show answer <kbd>space</kbd>
          </button>
        ) : (
          <>
            <button className="btn btn-wrong" onClick={() => onGrade('wrong')}>
              I missed it <kbd>1</kbd>
            </button>
            <button className="btn btn-correct" onClick={() => onGrade('correct')}>
              I got it <kbd>2</kbd>
            </button>
          </>
        )}
      </div>
    </div>
  )
}
