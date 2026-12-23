<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import Reader from '#lib/components/Reader.svelte';
  import { library } from '#lib/library.svelte.ts';

  const open = $derived(library.get(page.params.id ?? ''));
</script>

<svelte:head><title>{open?.paper.title ?? 'Paper not found'} - paper-margins</title></svelte:head>

{#if open}
  {#key open.paper.id}<Reader {open} />{/key}
{:else}
  <main>
    <h1>This paper is not open</h1>
    <p>Papers are kept only until the page is reloaded. <a href={resolve('/')}>Open the PDF again</a></p>
  </main>
{/if}

<style>
  main { max-width: 760px; margin: 0 auto; padding: 40px 24px; display: grid; gap: 12px; }
</style>
