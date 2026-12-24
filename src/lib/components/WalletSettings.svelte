<script>
  import Icon from './Icon.svelte';
  import { allWallets, balanceOf, setBalance, addWallet, removeWallet } from '../wallets.js';

  let newName = $state('');

  function add() {
    addWallet(newName);
    newName = '';
  }
  function remove(w) {
    if (balanceOf(w.id) !== 0) alert(`Move the money out of ${w.label} first (its balance must be 0).`);
    else if (confirm(`Delete the ${w.label} wallet?`)) removeWallet(w.id);
  }
</script>

<details style="margin-bottom:14px">
  <summary style="cursor:pointer;font-weight:650;font-size:13.5px">Manage wallets</summary>
  <div class="muted" style="font-size:12.5px;margin:8px 0 12px">
    To correct a balance, type what is in the wallet right now. To add new money, use the amount box above.
  </div>
  {#each allWallets() as w (w.id)}
    <div class="field">
      <label for="w-{w.id}">{w.label}</label>
      <div class="flex" style="gap:8px">
        <input id="w-{w.id}" class="input" type="number" step="0.01" value={balanceOf(w.id)} onchange={(e) => setBalance(w.id, e.target.value)} />
        {#if w.id.startsWith('w_')}
          <button class="tx-del" type="button" aria-label="Delete wallet" onclick={() => remove(w)}><Icon name="trash" size={15} /></button>
        {/if}
      </div>
    </div>
  {/each}
  <div class="flex" style="gap:8px">
    <input class="input" type="text" maxlength="20" placeholder="New wallet, e.g. Maya" aria-label="New wallet name" bind:value={newName} />
    <button class="btn" type="button" onclick={add}>Add</button>
  </div>
</details>
