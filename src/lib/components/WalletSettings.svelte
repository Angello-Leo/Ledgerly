<script>
  import Icon from './Icon.svelte';
  import { app } from '../store.svelte.js';
  import { allWallets, balanceOf, setBalance, addWallet, renameWallet, removeWallet } from '../wallets.js';

  let newName = $state('');

  function add() {
    addWallet(newName);
    newName = '';
  }
  function remove(w) {
    const subscribed = (app.settings.subscriptions || []).some((s) => s.active && (s.wallet || 'cash') === w.id);
    if (allWallets().length === 1) alert('You need at least one wallet.');
    else if (subscribed) alert(`A subscription is paid from ${w.label}. Pause or remove it first.`);
    else if (balanceOf(w.id) !== 0) alert(`${w.label} still has money. Transfer it out or set its balance to 0 first.`);
    else if (confirm(`Remove the ${w.label} wallet?`)) removeWallet(w.id);
  }
</script>

<details style="margin-bottom:14px">
  <summary style="cursor:pointer;font-weight:650;font-size:13.5px">Edit or remove wallets</summary>
  <div class="muted" style="font-size:12.5px;margin:8px 0 12px">
    Change a name, or type what is in the wallet right now. To add new money, use the amount box above.
  </div>
  {#each allWallets() as w (w.id)}
    <div class="flex" style="gap:8px;margin-bottom:8px">
      <input class="input" type="text" maxlength="20" aria-label="Wallet name" value={w.label} onchange={(e) => renameWallet(w.id, e.target.value)} />
      <input class="input" type="number" step="0.01" aria-label="{w.label} balance" value={balanceOf(w.id)} onchange={(e) => setBalance(w.id, e.target.value)} />
      <button class="tx-del" type="button" title="Remove" aria-label="Remove {w.label}" onclick={() => remove(w)}><Icon name="trash" size={15} /></button>
    </div>
  {/each}
  <div class="flex" style="gap:8px">
    <input class="input" type="text" maxlength="20" placeholder="New wallet, e.g. Maya" aria-label="New wallet name" bind:value={newName} />
    <button class="btn" type="button" onclick={add}>Add</button>
  </div>
</details>
