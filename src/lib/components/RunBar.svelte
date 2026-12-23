<script lang="ts">
  import { RUN_STATUS, type RunStatus } from '../core/agent.models.ts';
  import type { OpenPaper } from '../library.svelte.ts';

  let { open }: { open: OpenPaper } = $props();
  let limit = $state(0.1);
  const run = $derived(open.run);
  const running = $derived(run.status === RUN_STATUS.RUNNING);
  const usd = (v: number) => `$${v.toFixed(3)}`;
  const LABELS: Record<RunStatus, string> = {
    idle: 'The agent has not read this paper yet',
    running: 'Reading',
    done: 'Finished',
    stopped: 'Stopped by you',
    limit: 'Stopped at the limit',
    failed: 'Failed',
  };
</script>

<section aria-label="Agent">
  <div class="row">
    {#if running}
      <button onclick={() => open.stop()}>Stop</button>
    {:else}
      <button class="primary" disabled={!limit} onclick={() => open.read(limit)}>{run.status === RUN_STATUS.IDLE ? 'Ask the agent to read' : 'Read again'}</button>
    {/if}
    <strong class={{ running }}>{LABELS[run.status]}</strong>
    {#if run.status !== RUN_STATUS.IDLE}
      <span class="soft numbers">{run.steps} steps, {usd(run.costUsd)} of {usd(run.limitUsd)} (simulated)</span>
    {/if}
    <label class="soft small">Cost limit, $ <input type="number" min="0.005" max="1" step="0.005" bind:value={limit} disabled={running} /></label>
  </div>
  {#if run.log.length}
    {#if running}<p class="soft small last" aria-live="polite">{run.log.at(-1)}</p>{/if}
    <details class="small">
      <summary>All steps</summary>
      <ol>{#each run.log as line, i (i)}<li>{line}</li>{/each}</ol>
    </details>
  {/if}
</section>

<style>
  section { background: var(--paper); border-bottom: 1px solid var(--line); border-top: 1px solid var(--line); padding: 10px 24px; position: sticky; top: 0; z-index: 2; }
  .numbers { font-variant-numeric: tabular-nums; }
  .running { color: var(--agent); }
  label { margin-left: auto; display: flex; align-items: center; gap: 6px; }
  label input { width: 84px; padding: 4px 6px; }
  .last { margin-top: 6px; }
  details { margin-top: 2px; }
  ol { margin: 6px 0; padding-left: 28px; max-height: 180px; overflow: auto; }
</style>
