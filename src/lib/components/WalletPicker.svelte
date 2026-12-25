<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { app } from '../store.svelte.js';
  import { fmt } from '../format.js';
  import { allWallets, balanceOf } from '../wallets.js';

  let { value = $bindable(''), label } = $props();
  const code = $derived(app.settings.currency || 'PHP');
</script>

<div class="field">
  <div style="font-size:12.5px;font-weight:650;color:var(--text-2)">{label}</div>
  <div class="flex wrap" style="gap:8px" role="group" aria-label={label}>
    {#each allWallets() as w (w.id)}
      <button
        type="button"
        class="btn"
        style="flex:1;min-width:100px;flex-direction:column;gap:0;{value === w.id ? 'border-color:var(--brand);background:var(--brand-soft)' : ''}"
        aria-pressed={value === w.id}
        onclick={() => (value = w.id)}
      >
        <span>{w.label}</span>
        <span class="muted" style="font-size:12px">{fmt(balanceOf(w.id), code)}</span>
      </button>
    {/each}
  </div>
</div>
