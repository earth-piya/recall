import { generalKnowledge } from './general'

// ============================================================================
// QUESTION BANK (static)
//
// Dev entries marked `placeholder` are throwaway demo content.
// General-knowledge cards live in ./general.js and are appended below.
//
// Each question is STATIC and shared across all users. Anything about *how a
// specific user is doing* (correct/wrong counts, scheduling, due dates) is NOT
// stored here — it lives in per-user progress (see src/storage.js + src/srs.js).
//
// Question shape:
//   id         unique, stable string (used as the key to attach user progress)
//   category   grouping / topic (used for the topic filter)
//   question   the prompt shown for active recall
//   answer     revealed after the user has tried to recall
//   hint       optional nudge shown with the answer
//   difficulty optional metadata ('easy' | 'medium' | 'hard')
//   placeholder true while this is throwaway seed content
// ============================================================================

const devPlaceholders = [
  {
    id: 'ph_http_404',
    category: 'Placeholder · Web',
    question: 'PLACEHOLDER — What does an HTTP 404 status code mean?',
    answer: 'Not Found — the server reached but has no resource at that URL.',
    hint: 'It is a 4xx client error.',
    difficulty: 'easy',
    placeholder: true,
  },
  {
    id: 'ph_http_500',
    category: 'Placeholder · Web',
    question: 'PLACEHOLDER — What does an HTTP 500 status code mean?',
    answer: 'Internal Server Error — the server hit an unexpected condition it could not handle.',
    hint: 'It is a 5xx server error.',
    difficulty: 'easy',
    placeholder: true,
  },
  {
    id: 'ph_sql_index',
    category: 'Placeholder · Databases',
    question: 'PLACEHOLDER — Why can an index speed up reads but slow down writes?',
    answer:
      'Reads can use the index to avoid scanning; writes must also update the index structure, adding cost.',
    hint: 'Think about what has to stay in sync on every INSERT/UPDATE.',
    difficulty: 'medium',
    placeholder: true,
  },
  {
    id: 'ph_go_defer',
    category: 'Placeholder · Go',
    question:
      'PLACEHOLDER — What does this print, and in what order?\n\n```go\nfunc main() {\n    defer fmt.Println("A")\n    defer fmt.Println("B")\n    fmt.Println("C")\n}\n```',
    answer:
      'Prints `C`, then `B`, then `A`.\n\nDeferred calls run when the surrounding function **returns**, in **LIFO** order (last deferred runs first).',
    hint: 'Defers are tied to function return, not block scope.',
    difficulty: 'easy',
    placeholder: true,
  },
  {
    id: 'ph_idempotent',
    category: 'Placeholder · Web',
    question: 'PLACEHOLDER — What does it mean for an API operation to be idempotent?',
    answer: 'Doing it multiple times has the same effect as doing it once.',
    hint: 'PUT and DELETE are expected to have this property.',
    difficulty: 'medium',
    placeholder: true,
  },
]

export const questions = [...devPlaceholders, ...generalKnowledge]
