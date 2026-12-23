# AGENTS.md

paper-margins: a front-end demo of an agent that comments on papers. Everything is in English. Read `docs/adr/` first.

## Commands
`npm run dev` · `npm run check` (types) · `npm test` (node:test through tsx) · `npm run eval` (search quality) · `npm run build`

## Layout
- `src/lib/core/` – logic without Svelte or browser APIs; tests next to the code
- `src/lib/mock/` – the sample paper, `MockModel` (agent), `MockAnswerer` (threads)
- `src/lib/pdf/` – text of a PDF with pdf.js
- `src/lib/library.svelte.ts` – state of the page and the only place where the parts are put together
- `src/lib/components/`, `src/routes/` – the pages

## Rules
1. A comment is added only through `Margin.add`, which checks the quote. Never push to `comments` directly.
2. The id of an agent's comment comes from its passage and quote; running the agent again must add nothing.
3. A run always ends: cost limit, step limit, stop, or failure after the last attempt.
4. Say in the page and the README what is a mock. Do not describe planned parts as if they existed.
5. Relative imports in `src/lib` use the `.ts` extension, so tests run without a build.
6. Changed search or splitting? Run `npm run eval` and update the table in `docs/how-it-works.md`.
7. `BRIEF.md` is the owner's note: never commit it.
8. Commits, GitHub and publishing only when the owner says so.
