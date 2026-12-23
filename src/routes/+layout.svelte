<script lang="ts">
  import '@fontsource-variable/public-sans';
  import '@fontsource-variable/source-serif-4';
  import '../app.css';
  import { resolve } from '$app/paths';
  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
</script>

<header>
  <a href={resolve('/')}>paper-margins</a>
  <span class="soft small">Demo: the agent is a mock, no language model is used</span>
</header>
{@render children()}

<style>
  header { display: flex; gap: 6px 16px; align-items: baseline; flex-wrap: wrap; padding: 14px 24px; }
  a { font: 600 19px var(--text); color: var(--ink); text-decoration: none; }
</style>
