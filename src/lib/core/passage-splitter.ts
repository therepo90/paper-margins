import type { PageText, Passage } from './paper.models.ts';
import { Text } from './text.ts';

/** Cuts pages into passages. A passage never crosses a page or a section and never ends in the middle of a sentence. */
export class PassageSplitter {
  private static readonly MAX_HEADING_CHARS = 80;

  public constructor(private readonly maxChars = 700) {}

  public split(paperId: string, pages: readonly PageText[]): Passage[] {
    const passages: Passage[] = [];
    let section = '';
    for (const { page, blocks } of pages) {
      for (const block of blocks) {
        const text = block.replaceAll(/\s+/g, ' ').trim();
        if (!text) continue;
        if (PassageSplitter.isHeading(text)) {
          section = text;
          continue;
        }
        for (const part of this.parts(text)) {
          const index = passages.length;
          passages.push({ id: `${paperId}:${index}`, paperId, index, page, section, text: part });
        }
      }
    }
    return passages;
  }

  private parts(text: string): string[] {
    const parts: string[] = [];
    let current = '';
    for (const sentence of Text.sentences(text)) {
      if (current && current.length + 1 + sentence.length > this.maxChars) {
        parts.push(current);
        current = '';
      }
      current = current ? `${current} ${sentence}` : sentence;
    }
    return current ? [...parts, current] : parts;
  }

  /** Short, starts with a capital or a number, and does not end like a sentence. */
  private static isHeading(text: string): boolean {
    return text.length <= PassageSplitter.MAX_HEADING_CHARS && /^[\p{Lu}\d]/u.test(text) && !/[.,;:?!)]$/.test(text);
  }
}
