import { AUTHOR, type Reply } from '../core/paper.models.ts';
import type { SearchIndex } from '../core/search-index.ts';
import { Text } from '../core/text.ts';

/** Answers a question in a thread with the sentence of the paper that shares most words with it. No model involved. */
export class MockAnswerer {
  public constructor(private readonly index: SearchIndex) {}

  public answer(paperId: string, question: string): Reply {
    const wanted = new Set(Text.terms(question));
    const shared = (sentence: string) => new Set(Text.terms(sentence).filter((t) => wanted.has(t))).size;
    const best = this.index
      .search(question, 4, { paperId })
      .flatMap(({ passage }) => Text.sentences(passage.text).map((sentence) => ({ passage, sentence, score: shared(sentence) })))
      .reduce<{ passage: Reply['source']; sentence: string; score: number } | null>((a, b) => (b.score > (a?.score ?? 0) ? b : a), null);
    if (!best) return { author: AUTHOR.AGENT, body: 'I found nothing about this in the paper.', source: null };
    return { author: AUTHOR.AGENT, body: `The paper says: “${best.sentence}”`, source: best.passage };
  }
}
