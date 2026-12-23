# How it works

## Passages (chunking)

A whole paper is too long to search or to quote. `PassageSplitter` cuts it into pieces of up to 700 characters. A piece
never ends in the middle of a sentence and never crosses a page or a section, so every quote has an exact place.
Smaller pieces make search more precise but lose context; larger ones do the opposite.

## Vectors (embeddings)

An embedding turns a text into a list of numbers, so that similar texts get similar lists. Similarity is the cosine of the
angle between them. A real embedding model learns meaning: "nap" and "sleep" end up close together. The `HashEmbedder` of
this demo only hashes words and three-letter pieces, so it finds other forms of a word but no synonyms.

## Hybrid search

1. **Full text (BM25)**: a passage scores higher when it has more of the words asked for, when those words are rare in
   the paper, and when the passage is short.
2. **Vectors**: passages ordered by similarity to the question.
3. **Reciprocal rank fusion**: the two scores cannot be compared, but the places can. A passage gets `1 / (60 + place)`
   from each list, and the sums decide. A passage high in both lists wins.

`npm run eval` asks 14 questions about the sample paper:

| Mode | Right passage first | In the first three |
|---|---|---|
| Full text | 0.71 | 0.71 |
| Vectors (hashes) | 0.57 | 0.86 |
| Both | 0.71 | 0.79 |

Fusion does not beat vectors in the first three here. The set is small and the vectors are a stand-in, so read the numbers as
a way to compare changes, not as a result.

## Agent run

`AgentRunner` repeats three things: ask the model for the next action, do it, report it. The model can search, write a
comment, or finish. The model decides *what* to do; ordinary code decides what is *allowed*:

- **Quotes**: a comment is added only when its quote is in the passage, character for character.
- **Limits**: the run ends when the cost or the number of steps reaches its limit.
- **Retries**: a failed step is repeated up to three times with growing pauses.
- **No duplicates**: the id of an agent's comment comes from the passage and the quote, so a second run finds its own comments.
- **Stop**: an `AbortSignal` ends the current pause or request at once. Comments already written stay.

## What a full version would add

A server would keep papers in PostgreSQL with pgvector, do the slow work on a queue, call a real model behind the
`AgentModel` interface with the key in `.env`, and send the state of a run to the page as it changes. The text of a paper
would have to be treated as data, never as instructions: a PDF can contain "ignore your rules". The mock cannot be
fooled that way, so this demo proves nothing about it.
