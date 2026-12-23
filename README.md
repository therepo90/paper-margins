# paper-margins

Read a research paper together with an agent that writes comments in its margins.

![A paper with comments of the agent next to the sentences they quote](docs/images/reader.png)

**This is an early front-end demo. The agent is a mock:** no language model, no server and no database. Everything runs
in the browser, and nothing is saved when the page is reloaded.

## What works

- Open a PDF: its text is read in the browser and cut into passages. The file never leaves your computer.
- Search in all open papers by words and by vectors at the same time.
- Ask the agent to read. You see every step live, can stop it, and can set a cost limit.
- Each comment quotes a sentence that really is in the paper. An invented quote is rejected.
- Running the agent again adds no duplicates.
- Select text to write your own comment, and ask questions under any comment.

![Search results with their place in both lists](docs/images/search.png)

## What is a mock

| Part | In this demo |
|---|---|
| Agent | For the sample paper it repeats prepared notes (one with an invented quote, to show the check). For your PDF it picks sentences by simple rules |
| Answers in a thread | The sentence of the paper that shares most words with the question |
| Vectors | Hashes of words and their pieces. They know spelling, not meaning |
| Cost | Made up from the length of the text |
| Sample paper | Invented text, not a real study |

Real code, covered by tests: splitting into passages, full-text ranking (BM25), merging the two lists, the agent loop with
limits, retries and stop, and the check of quotes.

Known gaps: scanned PDFs, tables and formulas are not supported, and columns or headings of some PDFs may be cut wrongly.

## Run it

Needs Node.js 26.

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run eval     # how often search finds the right passage
npm run build    # static files in build/
```

## Technologies

| Technology | What it is for |
|---|---|
| SvelteKit, Svelte 5, Vite | the app, built to static files |
| TypeScript (strict) | everything |
| pdf.js | text of a PDF in the browser |
| Intl.Segmenter | splitting text into sentences and words |
| node:test, GitHub Actions | tests, type check and build on every push |

## Docs

- [How it works](docs/how-it-works.md): passages, vectors, hybrid search and agent runs explained
- [Decision records](docs/adr/README.md), [Changelog](CHANGELOG.md), [AGENTS.md](AGENTS.md)

## License

[MIT](LICENSE)
