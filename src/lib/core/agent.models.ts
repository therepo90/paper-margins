import type { Passage } from './paper.models.ts';

/** What the model asks for in one step. */
export type AgentAction =
  | { tool: 'search'; query: string }
  | { tool: 'comment'; passageId: string; quote: string; body: string }
  | { tool: 'finish' };

export interface ModelStep {
  action: AgentAction;
  costUsd: number;
}

/** The model behind the agent. MockModel implements it here; a real provider would implement it on a server. */
export interface AgentModel {
  /** The next step; `step` counts from 0. May throw, the runner retries. */
  next(step: number, passages: readonly Passage[], signal: AbortSignal): Promise<ModelStep>;
}

export const RUN_STATUS = { IDLE: 'idle', RUNNING: 'running', DONE: 'done', STOPPED: 'stopped', LIMIT: 'limit', FAILED: 'failed' } as const;
export type RunStatus = (typeof RUN_STATUS)[keyof typeof RUN_STATUS];

export interface RunState {
  status: RunStatus;
  steps: number;
  costUsd: number;
  limitUsd: number;
  log: string[];
}
