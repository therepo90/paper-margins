<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { library } from '#lib/library.svelte.ts';
  import { PdfError } from '#lib/pdf/pdf-reader.ts';

  let query = $state('');
  let error = $state('');
  let opening = $state(false);
  let picker: HTMLInputElement;
  const hits = $derived(library.search(query));
  const titleOf = (paperId: string) => library.get(paperId)?.paper.title ?? '';

  async function open(): Promise<void> {
    const file = picker.files?.[0];
    if (!file) return;
    picker.value = ''; // so the same file can be picked again
    error = '';
    opening = true;
    try {
      const { paper } = await library.open(file);
      await goto(resolve('/papers/[id]', { id: paper.id }));
    } catch (err) {
      error = err instanceof PdfError ? err.message : 'This file cannot be opened.';
    } finally {
      opening = false;
    }
  }
</script>

<svelte:head><title>paper-margins</title></svelte:head>

<main>
  <h1>Read a paper with someone who writes in the margins</h1>

  <section>
    <div class="row head">
      <h2>Papers</h2>
      <button onclick={() => picker.click()} disabled={opening}>{opening ? 'Reading the PDF…' : 'Open a PDF'}</button>
      <input bind:this={picker} type="file" accept="application/pdf" hidden onchange={open} />
    </div>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <ul>
      {#each library.papers as { paper, comments } (paper.id)}
        <li>
          <a href={resolve('/papers/[id]', { id: paper.id })}>{paper.title}</a>
          <p class="soft small">{paper.note}</p>
          <p class="soft small">{paper.passages.length} passages, {comments.length} {comments.length === 1 ? 'comment' : 'comments'}</p>
        </li>
      {/each}
    </ul>
  </section>

  <section>
    <label for="q"><h2>Search in all papers</h2></label>
    <input id="q" type="search" bind:value={query} placeholder="who covered the desk during the nap" />
    <ol>
      {#each hits as { passage, textRank, vectorRank } (passage.id)}
        <li>
          <a href={`${resolve('/papers/[id]', { id: passage.paperId })}#p${passage.index}`}>{titleOf(passage.paperId)}, page {passage.page}</a>
          <p class="passage">{passage.text}</p>
          <p class="soft small">{textRank ? `Full text: place ${textRank}` : 'Not in full text'} · {vectorRank ? `Vectors: place ${vectorRank}` : 'Not in vectors'}</p>
        </li>
      {/each}
    </ol>
    {#if query.trim() && !hits.length}<p class="soft">Nothing found.</p>{/if}
  </section>
</main>

<style>
  main { max-width: 760px; margin: 0 auto; padding: 40px 24px 80px; display: grid; gap: 40px; }
  h2 { font-size: 17px; }
  .head { justify-content: space-between; }
  ul, ol { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 10px; }
  li { background: var(--paper); padding: 16px 20px; border-radius: 4px; }
  li a { font: 600 18px/1.35 var(--text); }
  .passage { font: 16px/1.5 var(--text); margin: 6px 0; }
  label { display: block; margin-bottom: 8px; }
  .error { color: var(--you); margin-top: 8px; }
</style>
