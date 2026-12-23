import { HashEmbedder, type Embedder } from './embedder.ts';
import type { Passage } from './paper.models.ts';
import { Text } from './text.ts';

export const SEARCH_MODE = { TEXT: 'text', VECTOR: 'vector', BOTH: 'both' } as const;
export type SearchMode = (typeof SEARCH_MODE)[keyof typeof SEARCH_MODE];

export interface SearchHit {
  passage: Passage;
  score: number;
  /** Place in each of the two lists (1 = best), null when the list does not have it. */
  textRank: number | null;
  vectorRank: number | null;
}

interface Entry {
  passage: Passage;
  counts: Map<string, number>;
  length: number;
  vector: Float32Array;
}

/** Hybrid search: BM25 over words and cosine similarity over vectors, merged with reciprocal rank fusion. */
export class SearchIndex {
  private static readonly K1 = 1.2;
  private static readonly B = 0.75;
  /** Usual RRF constant: keeps the first place of one list from deciding alone. */
  private static readonly RRF_K = 60;
  private static readonly MIN_SIMILARITY = 0.12;
  private readonly entries: Entry[] = [];

  public constructor(private readonly embedder: Embedder) {}

  public add(passages: readonly Passage[]): void {
    for (const passage of passages) {
      if (this.entries.some((e) => e.passage.id === passage.id)) continue;
      const terms = Text.terms(`${passage.section} ${passage.text}`);
      const counts = new Map<string, number>();
      for (const t of terms) counts.set(t, (counts.get(t) ?? 0) + 1);
      this.entries.push({ passage, counts, length: terms.length, vector: this.embedder.embed(passage.text) });
    }
  }

  public search(query: string, limit: number, options: { mode?: SearchMode; paperId?: string } = {}): SearchHit[] {
    const { mode = SEARCH_MODE.BOTH, paperId } = options;
    const entries = paperId ? this.entries.filter((e) => e.passage.paperId === paperId) : this.entries;
    const text = mode === SEARCH_MODE.VECTOR ? [] : this.byText(query, entries);
    const vector = mode === SEARCH_MODE.TEXT ? [] : this.byVector(query, entries);
    const hits = new Map<string, SearchHit>();
    const collect = (list: Entry[], rankOf: 'textRank' | 'vectorRank') => {
      for (const [i, { passage }] of list.entries()) {
        const hit = hits.get(passage.id) ?? { passage, score: 0, textRank: null, vectorRank: null };
        hit[rankOf] = i + 1;
        hit.score += 1 / (SearchIndex.RRF_K + i + 1);
        hits.set(passage.id, hit);
      }
    };
    collect(text, 'textRank');
    collect(vector, 'vectorRank');
    return [...hits.values()].sort((a, b) => b.score - a.score).slice(0, limit);
  }

  private byText(query: string, entries: readonly Entry[]): Entry[] {
    const average = entries.reduce((sum, e) => sum + e.length, 0) / (entries.length || 1);
    const terms = new Set(Text.terms(query));
    return SearchIndex.ranked(entries, 0, (e) => {
      let score = 0;
      for (const term of terms) {
        const count = e.counts.get(term) ?? 0;
        if (!count) continue;
        const having = entries.filter((x) => x.counts.has(term)).length;
        const rarity = Math.log(1 + (entries.length - having + 0.5) / (having + 0.5));
        score += (rarity * count * (SearchIndex.K1 + 1)) / (count + SearchIndex.K1 * (1 - SearchIndex.B + (SearchIndex.B * e.length) / average));
      }
      return score;
    });
  }

  private byVector(query: string, entries: readonly Entry[]): Entry[] {
    const vector = this.embedder.embed(query);
    return SearchIndex.ranked(entries, SearchIndex.MIN_SIMILARITY, (e) => HashEmbedder.similarity(vector, e.vector));
  }

  private static ranked(entries: readonly Entry[], above: number, scoreOf: (e: Entry) => number): Entry[] {
    return entries
      .map((entry) => ({ entry, score: scoreOf(entry) }))
      .filter((x) => x.score > above)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.entry);
  }
}
