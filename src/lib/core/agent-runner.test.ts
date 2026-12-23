import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MockModel } from '../mock/mock-model.ts';
import { SAMPLE_ID, SAMPLE_NOTES, SAMPLE_PAGES } from '../mock/sample-paper.ts';
import { AgentRunner, type RunnerOptions } from './agent-runner.ts';
import { RUN_STATUS, type AgentModel, type RunState } from './agent.models.ts';
import { HashEmbedder } from './embedder.ts';
import { Margin } from './margin.ts';
import { PassageSplitter } from './passage-splitter.ts';
import { SearchIndex } from './search-index.ts';

const passages = new PassageSplitter().split(SAMPLE_ID, SAMPLE_PAGES);
const REAL_NOTES = SAMPLE_NOTES.length - 1; // one prepared note quotes a sentence that is not in the paper

function run(margin: Margin, options: Partial<RunnerOptions> = {}, model: AgentModel = new MockModel(0), signal = new AbortController().signal, onChange: (s: RunState) => void = () => {}) {
  const index = new SearchIndex(new HashEmbedder());
  index.add(passages);
  return new AgentRunner(model, index).run(passages, margin, { limitUsd: 1, retryDelayMs: 0, ...options }, signal, onChange);
}

describe('AgentRunner', () => {
  it('writes comments whose quotes are in the paper and rejects the invented one', async () => {
    const margin = new Margin();
    const state = await run(margin);
    assert.equal(state.status, RUN_STATUS.DONE);
    assert.equal(margin.comments.length, REAL_NOTES);
    assert.ok(margin.comments.every((c) => passages.find((p) => p.id === c.passageId)?.text.includes(c.quote)));
    assert.equal(state.log.filter((l) => l.startsWith('Rejected')).length, 1);
  });

  it('adds nothing when it runs again', async () => {
    const margin = new Margin();
    await run(margin);
    await run(margin);
    assert.equal(margin.comments.length, REAL_NOTES);
  });

  it('tries again when the model fails, and repeats no comment', async () => {
    const margin = new Margin();
    const state = await run(margin);
    assert.ok(state.log.some((l) => l.startsWith('Model error')));
    assert.equal(new Set(margin.comments.map((c) => c.id)).size, margin.comments.length);
  });

  it('gives up after maxAttempts', async () => {
    let calls = 0;
    const broken: AgentModel = { next: async () => { calls++; throw new Error('down'); } };
    const state = await run(new Margin(), { maxAttempts: 3 }, broken);
    assert.equal(state.status, RUN_STATUS.FAILED);
    assert.equal(calls, 3);
  });

  it('stops at the cost limit and keeps what it has', async () => {
    const margin = new Margin();
    const state = await run(margin, { limitUsd: 0.01 });
    assert.equal(state.status, RUN_STATUS.LIMIT);
    assert.ok(margin.comments.length > 0 && margin.comments.length < REAL_NOTES);
  });

  it('stops at the step limit when the model never finishes', async () => {
    const endless: AgentModel = { next: async () => ({ action: { tool: 'search', query: 'alarms' }, costUsd: 0 }) };
    const state = await run(new Margin(), { maxSteps: 5 }, endless);
    assert.deepEqual([state.status, state.steps], [RUN_STATUS.LIMIT, 5]);
  });

  it('stops at once when the person asks, and can continue later', async () => {
    const margin = new Margin();
    const stop = new AbortController();
    const state = await run(margin, {}, new MockModel(0), stop.signal, (s) => { if (s.steps === 4) stop.abort(); });
    assert.deepEqual([state.status, state.steps], [RUN_STATUS.STOPPED, 4]);
    await run(margin);
    assert.equal(margin.comments.length, REAL_NOTES);
  });
});
