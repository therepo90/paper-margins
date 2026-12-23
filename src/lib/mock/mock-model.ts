import type { AgentAction, AgentModel, ModelStep } from '../core/agent.models.ts';
import { AgentRunner } from '../core/agent-runner.ts';
import type { Passage } from '../core/paper.models.ts';
import { Text } from '../core/text.ts';
import { SAMPLE_ID, SAMPLE_NOTES } from './sample-paper.ts';

/**
 * Plays the part of a language model without one. For the sample paper it repeats prepared notes; for any other
 * paper it picks sentences by simple rules. Cost is made up from the length of the text, to show the limit working.
 */
export class MockModel implements AgentModel {
  private static readonly USD_PER_CHAR = 0.0000006;
  private static readonly RULES: { words: RegExp; query: string; body: string }[] = [
    { words: /\b(limitations?|however|although)\b/i, query: 'limitations', body: 'A caveat by the authors. Keep it in mind when you read the conclusions.' },
    { words: /\b(we (propose|present|introduce|show))\b/i, query: 'main claim', body: 'This looks like a main claim. Which part of the paper supports it?' },
    { words: /\b(p\s*[<=]\s*0?\.\d+|\d+(\.\d+)?\s?%)/i, query: 'results in numbers', body: 'A result with a number. Check what it is compared with.' },
    { words: /\b(future work|remains? (open|unclear))\b/i, query: 'open questions', body: 'An open question, a good place to continue from.' },
  ];
  private failedOnce = false;

  public constructor(private readonly stepDelayMs = 650) {}

  public async next(step: number, passages: readonly Passage[], signal: AbortSignal): Promise<ModelStep> {
    await AgentRunner.pause(this.stepDelayMs, signal);
    if (step === 3 && !this.failedOnce) {
      this.failedOnce = true; // so the retry can be seen
      throw new Error('mock model is busy');
    }
    const action = MockModel.plan(passages)[step] ?? { tool: 'finish' };
    const read = passages.reduce((sum, p) => sum + p.text.length, 0);
    return { action, costUsd: Math.min(read, 20_000) * MockModel.USD_PER_CHAR };
  }

  private static plan(passages: readonly Passage[]): AgentAction[] {
    const notes = passages[0]?.paperId === SAMPLE_ID ? SAMPLE_NOTES : MockModel.notesByRules(passages);
    return notes.flatMap(({ query, quote, body }): AgentAction[] => {
      // a quote that is nowhere still goes out: the runner must catch it, as with a real model
      const passageId = passages.find((p) => p.text.includes(quote))?.id ?? passages[0]?.id ?? '';
      return [{ tool: 'search', query }, { tool: 'comment', passageId, quote, body }];
    });
  }

  private static notesByRules(passages: readonly Passage[]): { query: string; quote: string; body: string }[] {
    const sentences = passages.flatMap((p) => Text.sentences(p.text)).filter((s) => s.length > 40 && s.length < 320);
    return MockModel.RULES.flatMap(({ words, query, body }) => {
      const quote = sentences.find((s) => words.test(s));
      return quote ? [{ query, quote, body }] : [];
    });
  }
}
