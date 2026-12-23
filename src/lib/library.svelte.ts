import { RUN_STATUS, type RunState } from './core/agent.models.ts';
import { AgentRunner } from './core/agent-runner.ts';
import { HashEmbedder } from './core/embedder.ts';
import { Margin, type AddResult } from './core/margin.ts';
import { AUTHOR, type MarginComment, type PageText, type Paper, type Passage } from './core/paper.models.ts';
import { PassageSplitter } from './core/passage-splitter.ts';
import { SearchIndex, type SearchHit } from './core/search-index.ts';
import { MockAnswerer } from './mock/mock-answerer.ts';
import { MockModel } from './mock/mock-model.ts';
import { SAMPLE_ID, SAMPLE_NOTE, SAMPLE_PAGES, SAMPLE_TITLE } from './mock/sample-paper.ts';
import { PdfReader } from './pdf/pdf-reader.ts';

const DEFAULT_LIMIT_USD = 0.1;

/** Everything of one paper that the page shows. */
export class OpenPaper {
  public comments = $state<MarginComment[]>([]);
  public run = $state<RunState>({ status: RUN_STATUS.IDLE, steps: 0, costUsd: 0, limitUsd: DEFAULT_LIMIT_USD, log: [] });
  private stopper: AbortController | null = null;

  public constructor(
    public readonly paper: Paper,
    private readonly index: SearchIndex,
  ) {}

  public async read(limitUsd: number): Promise<void> {
    if (this.stopper) return;
    this.stopper = new AbortController();
    try {
      const runner = new AgentRunner(new MockModel(), this.index);
      await runner.run(this.paper.passages, new Margin(this.comments), { limitUsd }, this.stopper.signal, (state) => (this.run = state));
    } finally {
      this.stopper = null;
    }
  }

  public stop(): void {
    this.stopper?.abort();
  }

  public comment(passage: Passage, quote: string, body: string): AddResult {
    return new Margin(this.comments).add(AUTHOR.YOU, passage, quote, body);
  }

  public ask(comment: MarginComment, question: string): void {
    comment.replies.push({ author: AUTHOR.YOU, body: question, source: null });
    comment.replies.push(new MockAnswerer(this.index).answer(this.paper.id, question));
  }
}

/** The papers of this browser tab. Nothing is saved: reloading the page starts again with the sample. */
class Library {
  public papers = $state<OpenPaper[]>([]);
  private readonly index = new SearchIndex(new HashEmbedder());

  public constructor() {
    this.add(SAMPLE_ID, SAMPLE_TITLE, SAMPLE_NOTE, SAMPLE_PAGES);
  }

  public get(id: string): OpenPaper | undefined {
    return this.papers.find((p) => p.paper.id === id);
  }

  public search(query: string): SearchHit[] {
    return this.index.search(query, 6);
  }

  /** The id comes from the content, so the same file opened twice is one paper. */
  public async open(file: File): Promise<OpenPaper> {
    const pages = await PdfReader.read(file);
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(pages)));
    const id = [...new Uint8Array(hash).subarray(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
    return this.get(id) ?? this.add(id, file.name.replace(/\.pdf$/i, ''), `Your PDF, ${pages.length} ${pages.length === 1 ? 'page' : 'pages'}. It stays in this browser tab.`, pages);
  }

  private add(id: string, title: string, note: string, pages: PageText[]): OpenPaper {
    const passages = new PassageSplitter().split(id, pages);
    this.index.add(passages);
    const open = new OpenPaper({ id, title, note, passages }, this.index);
    this.papers.push(open);
    return open;
  }
}

export const library = new Library();
