<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import Icon from './Icon.svelte';
  let { insights = [] } = $props();
  const iconFor = { tip: 'sparkles', warn: 'alert', good: 'check', info: 'info' };
</script>

{#if insights.length}
  <div class="grid" style="gap:12px">
    {#each insights as it}
      <div class="insight {it.kind}">
        <div class="ic"><Icon name={iconFor[it.kind] || 'info'} size={17} /></div>
        <div>
          <div class="t">{it.title}</div>
          <div class="b">{it.body}</div>
        </div>
      </div>
    {/each}
  </div>
{:else}
  <div class="muted" style="font-size:13.5px">No suggestions yet — add a few expenses to get started.</div>
{/if}
