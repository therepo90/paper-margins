import type { Author, MarginComment, Passage } from './paper.models.ts';

export const ADD_RESULT = { ADDED: 'added', EXISTS: 'exists', NOT_IN_TEXT: 'not-in-text' } as const;
export type AddResult = (typeof ADD_RESULT)[keyof typeof ADD_RESULT];

/** The comments of one paper. Keeps two promises: every quote is really in its passage, and nothing is added twice. */
export class Margin {
  public constructor(public readonly comments: MarginComment[] = []) {}

  public add(author: Author, passage: Passage, quote: string, body: string): AddResult {
    const exact = quote.trim();
    if (!exact || !passage.text.includes(exact)) return ADD_RESULT.NOT_IN_TEXT;
    // the agent has one comment per quote, so a repeated run finds its own; a person may write several
    const id = author === 'agent' ? `agent|${passage.id}|${exact}` : `you|${passage.id}|${exact}|${body}`;
    if (this.comments.some((c) => c.id === id)) return ADD_RESULT.EXISTS;
    this.comments.push({ id, passageId: passage.id, author, quote: exact, body, replies: [] });
    return ADD_RESULT.ADDED;
  }
}
