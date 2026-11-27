import { useState } from 'react'
import { newId, categoriesOf } from '../bank'
import { renderMarkdown } from '../markdown'

const EMPTY = { id: null, category: '', question: '', answer: '', hint: '', difficulty: 'easy' }

export default function ManageQuestions({ bank, onSave, onDelete, onResetDefaults, onBack }) {
  const [form, setForm] = useState(EMPTY)
  const [preview, setPreview] = useState(false)
  const editing = form.id !== null
  const cats = categoriesOf(bank)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  function submit(e) {
    e.preventDefault()
    if (!form.question.trim() || !form.answer.trim()) return
    onSave({
      id: form.id || newId(),
      category: form.category.trim() || 'Uncategorized',
      question: form.question,
      answer: form.answer,
      hint: form.hint,
      difficulty: form.difficulty,
      placeholder: false,
    })
    setForm(EMPTY)
    setPreview(false)
  }

  function edit(q) {
    setForm({
      id: q.id,
      category: q.category || '',
      question: q.question || '',
      answer: q.answer || '',
      hint: q.hint || '',
      difficulty: q.difficulty || 'easy',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="manage">
      <div className="manage-head">
        <h1>Manage questions</h1>
        <button className="btn btn-ghost" onClick={onBack}>
          ← back to study
        </button>
      </div>

      {/* editor */}
      <form className="panel editor" onSubmit={submit}>
        <div className="editor-head">
          <h2>{editing ? 'Edit question' : 'New question'}</h2>
          <label className="preview-toggle">
            <input type="checkbox" checked={preview} onChange={(e) => setPreview(e.target.checked)} />
            preview markdown
          </label>
        </div>

        <div className="row">
          <label className="field">
            <span>Category</span>
            <input list="cats" value={form.category} onChange={set('category')} placeholder="e.g. Go · concurrency" />
            <datalist id="cats">
              {cats.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
          <label className="field field-sm">
            <span>Difficulty</span>
            <select value={form.difficulty} onChange={set('difficulty')}>
              <option value="easy">easy</option>
              <option value="medium">medium</option>
              <option value="hard">hard</option>
            </select>
          </label>
        </div>

        <label className="field">
          <span>Question <em className="muted">(markdown + ```code``` supported)</em></span>
          {preview ? (
            <div className="preview" dangerouslySetInnerHTML={{ __html: renderMarkdown(form.question) }} />
          ) : (
            <textarea rows={4} value={form.question} onChange={set('question')} required />
          )}
        </label>

        <label className="field">
          <span>Answer</span>
          {preview ? (
            <div className="preview" dangerouslySetInnerHTML={{ __html: renderMarkdown(form.answer) }} />
          ) : (
            <textarea rows={4} value={form.answer} onChange={set('answer')} required />
          )}
        </label>

        <label className="field">
          <span>Hint <em className="muted">(optional)</em></span>
          <input value={form.hint} onChange={set('hint')} />
        </label>

        <div className="actions">
          {editing && (
            <button type="button" className="btn" onClick={() => setForm(EMPTY)}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-primary">
            {editing ? 'Save changes' : 'Add question'}
          </button>
        </div>
      </form>

      {/* list */}
      <div className="bank-list">
        <div className="bank-list-head">
          <h2>{bank.length} question(s)</h2>
          <button className="btn btn-ghost" onClick={onResetDefaults} title="Re-seed from the built-in defaults">
            restore defaults
          </button>
        </div>
        {bank.map((q) => (
          <div className="bank-row" key={q.id}>
            <div className="bank-row-main">
              <div className="bank-row-meta">
                <span className="badge">{q.category}</span>
                {q.placeholder && <span className="badge badge-warn">placeholder</span>}
              </div>
              <div className="bank-row-q" dangerouslySetInnerHTML={{ __html: renderMarkdown(q.question) }} />
            </div>
            <div className="bank-row-actions">
              <button className="btn btn-ghost" onClick={() => edit(q)}>
                edit
              </button>
              <button className="btn btn-ghost danger" onClick={() => onDelete(q.id)}>
                delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
