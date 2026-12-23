<script lang="ts">
  import { AUTHOR, type MarginComment } from '../core/paper.models.ts';

  let { comment, active, onpick, onask }: { comment: MarginComment; active: boolean; onpick: () => void; onask: (question: string) => void } = $props();
  let question = $state('');
  const nameOf = (author: string) => (author === AUTHOR.AGENT ? 'Agent' : 'You');

  function ask(e: SubmitEvent): void {
    e.preventDefault();
    if (!question.trim()) return;
    onask(question.trim());
    question = '';
  }
</script>

<article class={[comment.author, { active }]}>
  <button class="pick" onclick={onpick} aria-expanded={active}>
    <span class="name">{nameOf(comment.author)}</span>
    <span class="quote">“{comment.quote}”</span>
    <span class="body">{comment.body}</span>
    {#if !active && comment.replies.length}<span class="soft small">{comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}</span>{/if}
  </button>
  {#if active}
    {#each comment.replies as reply, i (i)}
      <div class="reply {reply.author}">
        <span class="name">{nameOf(reply.author)}</span>
        <p>{reply.body}</p>
        {#if reply.source}<a class="small" href="#p{reply.source.index}">Page {reply.source.page}</a>{/if}
      </div>
    {/each}
    <form onsubmit={ask}>
      <input bind:value={question} placeholder="Ask about the paper" aria-label="Ask about the paper" />
      <button type="submit" disabled={!question.trim()}>Ask</button>
    </form>
  {/if}
</article>

<style>
  article { --pen: var(--agent); padding: 2px 0 2px 14px; border-left: 2px solid var(--pen); }
  article.you, .reply.you { --pen: var(--you); }
  .reply.agent { --pen: var(--agent); }
  article.active { background: var(--paper); padding: 10px 14px; border-radius: 0 4px 4px 0; }
  .pick { all: unset; display: grid; gap: 3px; cursor: pointer; width: 100%; box-sizing: border-box; }
  .pick:focus-visible { outline: 2px solid var(--agent); outline-offset: 4px; }
  .name { font-weight: 700; font-size: 13px; color: var(--pen); }
  .quote { font: italic 14px/1.4 var(--text); color: var(--ink-soft); display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .active .quote { display: block; }
  .body { line-height: 1.45; }
  .reply { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--line); }
  form { display: flex; gap: 6px; margin-top: 10px; }
</style>
