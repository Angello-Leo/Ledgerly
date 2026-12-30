<script>
  import { allWallets } from '../wallets.js';
  let { value = $bindable('all') } = $props();
</script>

<div class="chips" role="group" aria-label="Wallet">
  {#each [{ id: 'all', label: 'All wallets' }, ...allWallets()] as w (w.id)}
    <button type="button" class={['btn', 'btn-sm', { 'chip-on': value === w.id }]} aria-pressed={value === w.id} onclick={() => (value = w.id)}>{w.label}</button>
  {/each}
</div>
