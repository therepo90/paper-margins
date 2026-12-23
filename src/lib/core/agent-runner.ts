import { RUN_STATUS, type AgentModel, type ModelStep, type RunState, type RunStatus } from './agent.models.ts';
import { ADD_RESULT, type Margin } from './margin.ts';
import { AUTHOR, type Passage } from './paper.models.ts';
import type { SearchIndex } from './search-index.ts';

export interface RunnerOptions {
  limitUsd: number;
  maxSteps?: number;
  maxAttempts?: number;
  retryDelayMs?: number;
}

/**
 * Runs the agent step by step: ask the model, do what it asked for, report. Ends when the model finishes, the person
 * stops it, or a limit is reached. Running it again is safe: comments that are already there are not added twice.
 */
export class AgentRunner {
  public constructor(
    private readonly model: AgentModel,
    private readonly index: SearchIndex,
  ) {}

  public async run(passages: readonly Passage[], margin: Margin, options: RunnerOptions, signal: AbortSignal, onChange: (state: RunState) => void): Promise<RunState> {
    const { limitUsd, maxSteps = 40 } = options;
    const state: RunState = { status: RUN_STATUS.RUNNING, steps: 0, costUsd: 0, limitUsd, log: [] };
    const report = (line: string) => {
      state.log.push(line);
      onChange({ ...state, log: [...state.log] });
    };
    const end = (status: RunStatus, line: string) => {
      state.status = status;
      report(line);
      return state;
    };
    report('Started reading');
    try {
      while (state.steps < maxSteps) {
        const { action, costUsd } = await this.ask(state.steps, passages, options, signal, report);
        state.steps++;
        state.costUsd += costUsd;
        if (action.tool === 'finish') return end(RUN_STATUS.DONE, 'Finished');
        if (action.tool === 'search') {
          const hits = this.index.search(action.query, 3, { paperId: passages[0]?.paperId });
          report(`Searched for "${action.query}": ${hits.length} passages`);
        } else {
          report(AgentRunner.comment(margin, passages, action));
        }
        // checked after the step: its cost is already spent, so its result is kept
        if (state.costUsd >= limitUsd) return end(RUN_STATUS.LIMIT, 'Stopped: the cost limit is reached');
      }
      return end(RUN_STATUS.LIMIT, 'Stopped: too many steps');
    } catch (err) {
      if (signal.aborted) return end(RUN_STATUS.STOPPED, 'Stopped by you');
      return end(RUN_STATUS.FAILED, `Failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  private static comment(margin: Margin, passages: readonly Passage[], action: { passageId: string; quote: string; body: string }): string {
    const passage = passages.find((p) => p.id === action.passageId);
    const result = passage ? margin.add(AUTHOR.AGENT, passage, action.quote, action.body) : ADD_RESULT.NOT_IN_TEXT;
    if (result === ADD_RESULT.ADDED) return `Commented on page ${passage?.page}`;
    if (result === ADD_RESULT.EXISTS) return 'Skipped a comment that is already there';
    return `Rejected a comment: "${action.quote}" is not in the text`;
  }

  /** One step of the model, repeated with growing pauses when it fails. */
  private async ask(step: number, passages: readonly Passage[], options: RunnerOptions, signal: AbortSignal, report: (line: string) => void): Promise<ModelStep> {
    const { maxAttempts = 3, retryDelayMs = 400 } = options;
    for (let attempt = 1; ; attempt++) {
      signal.throwIfAborted();
      try {
        const result = await this.model.next(step, passages, signal);
        signal.throwIfAborted();
        return result;
      } catch (err) {
        if (signal.aborted || attempt >= maxAttempts) throw err;
        report(`Model error, trying again (${attempt + 1} of ${maxAttempts})`);
        await AgentRunner.pause(retryDelayMs * 2 ** (attempt - 1), signal);
      }
    }
  }

  /** A pause that ends at once when the person presses Stop. */
  public static pause(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal.aborted) return reject(signal.reason);
      const onAbort = () => {
        clearTimeout(timer);
        reject(signal.reason);
      };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }
}
