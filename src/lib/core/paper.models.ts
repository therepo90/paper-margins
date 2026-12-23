/** One page as it comes out of a PDF: blocks of text in reading order. */
export interface PageText {
  page: number;
  blocks: string[];
}

/** A piece of a paper small enough to search and to quote. */
export interface Passage {
  id: string;
  paperId: string;
  index: number;
  page: number;
  section: string;
  text: string;
}

export interface Paper {
  id: string;
  title: string;
  /** Where the text comes from, shown under the title. */
  note: string;
  passages: Passage[];
}

export const AUTHOR = { AGENT: 'agent', YOU: 'you' } as const;
export type Author = (typeof AUTHOR)[keyof typeof AUTHOR];

export interface Reply {
  author: Author;
  body: string;
  /** Passage an answer is based on. */
  source: Passage | null;
}

export interface MarginComment {
  id: string;
  passageId: string;
  author: Author;
  /** Exactly as it stands in the passage. */
  quote: string;
  body: string;
  replies: Reply[];
}
