<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { AUTHOR, type MarginComment, type Passage } from '../core/paper.models.ts';
  import type { OpenPaper } from '../library.svelte.ts';
  import CommentCard from './CommentCard.svelte';
  import RunBar from './RunBar.svelte';

  let { open }: { open: OpenPaper } = $props();
  const { paper } = untrack(() => open);

  let active = $state<string | null>(null);
  let draft = $state<{ passage: Passage; quote: string; body: string } | null>(null);
  let sheet: HTMLElement;
  let margin: HTMLElement;
  let tops = $state<Record<string, number>>({});
  let marginHeight = $state(0);

  const byId = new Map(paper.passages.map((p) => [p.id, p]));
  const startOf = (c: MarginComment) => byId.get(c.passageId)?.text.indexOf(c.quote) ?? 0;
  const ordered = $derived(
    [...open.comments].sort((a, b) => (byId.get(a.passageId)?.index ?? 0) - (byId.get(b.passageId)?.index ?? 0) || startOf(a) - startOf(b)),
  );

  /** The passage cut into plain and marked pieces. Overlapping quotes: the first one is marked. */
  function pieces(passage: Passage): { text: string; comment: MarginComment | null }[] {
    const out: { text: string; comment: MarginComment | null }[] = [];
    let at = 0;
    for (const comment of ordered) {
      const start = comment.passageId === passage.id ? startOf(comment) : -1;
      if (start < at) continue;
      if (start > at) out.push({ text: passage.text.slice(at, start), comment: null });
      out.push({ text: comment.quote, comment });
      at = start + comment.quote.length;
    }
    if (at < passage.text.length) out.push({ text: passage.text.slice(at), comment: null });
    return out;
  }

  /** Puts every comment next to its quote and pushes it down when the one above needs the room. */
  function place(): void {
    if (!sheet || !margin) return;
    const origin = margin.getBoundingClientRect().top;
    const next: Record<string, number> = {};
    let free = 0;
    for (const card of margin.querySelectorAll<HTMLElement>('[data-card]')) {
      const id = card.dataset.card ?? '';
      const passageId = card.dataset.passage ?? '';
      const target = [...sheet.querySelectorAll<HTMLElement>('mark')].find((m) => m.dataset.comment === id) ?? sheet.querySelector<HTMLElement>(`[data-passage="${passageId}"]`);
      const wanted = target ? target.getBoundingClientRect().top - origin : 0;
      next[id] = Math.max(wanted, free);
      free = next[id] + card.offsetHeight + 18;
    }
    tops = next;
    marginHeight = free;
  }

  $effect(() => {
    // what can change the height or the order of the cards
    void [active, draft, open.comments.map((c) => c.replies.length)];
    void tick().then(place);
  });
  $effect(() => {
    const observer = new ResizeObserver(place);
    observer.observe(sheet);
    return () => observer.disconnect();
  });
  $effect(() => {
    const target = document.getElementById(location.hash.slice(1));
    target?.scrollIntoView({ block: 'center' });
  });

  function pick(comment: MarginComment, scroll: boolean): void {
    active = active === comment.id && !scroll ? null : comment.id;
    if (scroll) margin.querySelector(`[data-card="${CSS.escape(comment.id)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /** Text selected inside one passage becomes the quote of a new comment. */
  function select(): void {
    const selection = getSelection();
    const quote = selection?.toString().trim() ?? '';
    const passageOf = (node: Node | null | undefined) => (node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>('[data-passage]')?.dataset.passage;
    const id = passageOf(selection?.anchorNode);
    const passage = id && id === passageOf(selection?.focusNode) ? byId.get(id) : undefined;
    if (quote.length > 2 && passage?.text.includes(quote)) draft = { passage, quote, body: '' };
  }

  function save(e: SubmitEvent): void {
    e.preventDefault();
    if (!draft?.body.trim()) return;
    open.comment(draft.passage, draft.quote, draft.body.trim());
    draft = null;
  }
</script>

<RunBar {open} />

<div class="desk">
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <article class="sheet" bind:this={sheet} onmouseup={select} onkeyup={select}>
    <h1>{paper.title}</h1>
    <p class="soft small note">{paper.note}</p>
    {#each paper.passages as passage, i (passage.id)}
      {#if paper.passages[i - 1]?.page !== passage.page}<p class="page soft small">Page {passage.page}</p>{/if}
      {#if passage.section && paper.passages[i - 1]?.section !== passage.section}<h2>{passage.section}</h2>{/if}
      <p class="passage" id="p{passage.index}" data-passage={passage.id}>{#each pieces(passage) as { text, comment }, n (n)}{#if comment}<mark class={[comment.author, { active: active === comment.id }]} data-comment={comment.id}><!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions --><span onclick={() => pick(comment, true)}>{text}</span></mark>{:else}{text}{/if}{/each}</p>
    {/each}
  </article>

  <aside bind:this={margin} style:min-height="{marginHeight}px" aria-label="Comments">
    {#if !ordered.length && !draft}
      <p class="soft empty">The margins are empty. Ask the agent to read, or select some text to write a comment yourself.</p>
    {/if}
    {#if draft}
      <form class="draft" onsubmit={save}>
        <p class="quote">“{draft.quote}”</p>
        <!-- svelte-ignore a11y_autofocus -->
        <textarea bind:value={draft.body} aria-label="Your comment" placeholder="Your comment" autofocus></textarea>
        <div class="row">
          <button class="primary" type="submit" disabled={!draft.body.trim()}>Add comment</button>
          <button class="quiet" type="button" onclick={() => (draft = null)}>Cancel</button>
        </div>
      </form>
    {/if}
    {#each ordered as comment (comment.id)}
      <div class="slot" data-card={comment.id} data-passage={comment.passageId} style:top="{tops[comment.id] ?? 0}px">
        <CommentCard {comment} active={active === comment.id} onpick={() => pick(comment, false)} onask={(q) => open.ask(comment, q)} />
      </div>
    {/each}
  </aside>
</div>

<style>
  .desk { display: grid; grid-template-columns: minmax(0, 680px) minmax(260px, 340px); gap: 28px; justify-content: center; padding: 28px 24px 80px; }
  .sheet { background: var(--paper); padding: 56px 60px 72px; box-shadow: 0 1px 2px rgb(29 43 58 / 0.12); }
  .note { margin-top: 10px; }
  .page { margin-top: 32px; padding-top: 10px; border-top: 1px solid var(--line); }
  h2 { font: 600 20px/1.3 var(--text); margin: 22px 0 8px; }
  .passage { font: 17px/1.62 var(--text); margin-bottom: 14px; scroll-margin: 160px; }
  .passage:target { box-shadow: -14px 0 0 var(--paper), -17px 0 0 var(--agent); }
  mark { background: var(--agent-mark); color: inherit; cursor: pointer; padding: 1px 0; box-decoration-break: clone; -webkit-box-decoration-break: clone; }
  mark.you { background: var(--you-mark); }
  mark.active { box-shadow: 0 2px 0 var(--agent); }
  mark.you.active { box-shadow: 0 2px 0 var(--you); }
  aside { position: relative; }
  .slot { position: absolute; left: 0; right: 0; transition: top 0.25s ease; }
  .empty { padding-top: 56px; }
  .draft { position: sticky; top: 120px; z-index: 1; background: var(--paper); border-left: 2px solid var(--you); padding: 14px; display: grid; gap: 8px; box-shadow: 0 6px 24px rgb(29 43 58 / 0.18); }
  .quote { font: italic 14px/1.4 var(--text); color: var(--ink-soft); }

  @media (max-width: 900px) {
    .desk { grid-template-columns: minmax(0, 1fr); padding: 16px 12px 60px; }
    .sheet { padding: 28px 22px 36px; }
    aside { min-height: 0 !important; display: grid; gap: 18px; padding: 0 10px; align-content: start; }
    .slot { position: static; }
    .empty { padding-top: 0; }
    .draft { position: fixed; top: auto; bottom: 12px; left: 12px; right: 12px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .slot { transition: none; }
  }
</style>
