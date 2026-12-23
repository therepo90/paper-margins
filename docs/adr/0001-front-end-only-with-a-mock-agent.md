# 0001. Front-end only, with a mock agent

- Status: Accepted
- Date: 2026-12-23

## Context
The first idea was a server with PostgreSQL, pgvector, a queue and a language model. The owner decided to start with a mock
and without a back end, and not to download an embedding model.

## Decision
- A SvelteKit app built to static files. State lives in memory and is lost on reload.
- The logic (`src/lib/core`) is plain TypeScript without Svelte or the browser, so it can move to a server.
- The model is behind `AgentModel` and the vectors behind `Embedder`. The stand-ins are in `src/lib/mock` and
  `HashEmbedder`.
- PDFs are read in the browser with pdf.js.
- The page and the README say what is a mock.
- No dependency injection container and no zod: there is one wiring place and no input from a network.

## Consequences
- Anyone can try it without a key, a database or cost.
- It does not show queues, a database or a real model. The README must not claim them.
- A back end needs a new ADR.
