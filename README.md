# Recall

A study app for dev knowledge and general knowledge using **active recall + spaced repetition** — answer from memory,
grade yourself, and the app schedules each card so things you miss come back sooner and things you
know come back later.

Built for a "how I use AI" talk (see `../fri/recall-tool.md` for the design brief), but usable
personally too.

> **Status:** v1 built 2026-07-07. 2026-11-27: added general-knowledge starter cards (Animals,
> Geography, History, Science) and a multi-topic picker. Dev questions are still placeholders.
> Learning plan for the general-knowledge side: `../fri/general-knowledge.md`.

## Run it

```bash
cd /Users/piyawatpetchyoung/dev/recall
npm install     # first time only
npm run dev     # opens http://localhost:5181/
```

`Ctrl+C` to stop. Other scripts: `npm run build`, `npm run preview`.

## How it works

- **Question bank** — static seed in `src/data/questions.js` (dev placeholders) + `src/data/general.js`
  (general-knowledge cards: the question is the hook, the answer is the story). The live editable bank
  lives in localStorage (`src/bank.js`). Seed cards added later are merged in on load; seed cards you
  delete are remembered and stay deleted. Edit cards in-app via the **"manage questions"** button.
- **Topics** — on the start screen, pick one or more topics (chips show due / total). Only those
  topics go into the session. The choice is remembered in localStorage.
- **Per-user progress** — separate from the bank, keyed by `userId` + `questionId`
  (`src/storage.js`). Editing a card keeps its history because the `id` is stable.
- **Scheduler** — SM-2-lite in `src/srs.js`, isolated behind `schedule()`.
- **Rendering** — tiny markdown/code renderer in `src/markdown.js`; stats in `src/stats.js`.
- **UI** — `src/App.jsx` (session flow, keyboard, screens) + `src/components/`.

### Keyboard
`Space`/`Enter` reveal & continue · `1` missed · `2` got it.

## Aesthetic — "Rust & Bone" (retro / pixel)

Warm, muted brick-red + ochre + olive on a dark warm CRT background. Decisions made and locked:

- **Palette:** bg `#241f1c`, surface `#302823`, border `#4d413b`, text `#ece0cf`, muted `#a99e90`,
  brand `#b5533c`, brand-deep `#8f3f2e`, correct `#8a9a5b`, missed `#c65f3f`, ochre `#cc9a4b`.
  (Defined as CSS vars at the top of `src/styles.css`.)
- **Fonts:** Press Start 2P (pixel) for chrome/UI; VT323 for readable body; a real code font
  (`Cascadia Code` → `Google Sans Code` → `JetBrains Mono`) for code snippets — **never pixel font
  for code**. Loaded in `index.html`.
- **Treatment:** hard edges, chunky 2px borders, solid offset drop-shadows (buttons "clunk" on
  press), CRT scanlines + vignette. Type sized up for TV legibility (base 24px).
- Scratch design preview lives at `public/mockup.html` (→ `http://localhost:5181/mockup.html`).
  **Delete before shipping.**

## Resume / next steps

See the backlog in `../fri/recall-tool.md`. Most-wanted first:
1. **Seed real dev questions** (dev ones are placeholders; general-knowledge cards are real).
2. Finer grading (Again/Hard/Good/Easy) + sub-day learning steps.
3. AI angle: "explain this" button, AI-judged grading, or AI question generation (hybrid).
4. Weakness report / study heatmap; export-import bank.
5. Fun games layer — `../fri/recall-games.md`.
