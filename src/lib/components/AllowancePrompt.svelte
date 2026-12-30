<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { untrack } from 'svelte';
  import Modal from './Modal.svelte';
  import WalletPicker from './WalletPicker.svelte';
  import { app, updateSettings, receiveAllowance, setAllowanceEvery } from '../store.svelte.js';
  import { allWallets } from '../wallets.js';
  import { fmt } from '../format.js';
  import { PERIODS, allowanceKey, convertAmount } from '../period.js';

  let { onLater } = $props();
  const code = $derived(app.settings.currency || 'PHP');

  // Start with what was chosen last time.
  const saved = untrack(() => ({ ...app.settings }));
  let every = $state(saved.allowanceEvery || 'monthly');
  let wallet = $state(untrack(() => (allWallets().some((w) => w.id === saved.allowanceWallet) ? saved.allowanceWallet : '')));
  let changing = $state(!(saved.monthlyIncome > 0));
  let amount = $state('');
  let mute = $state(false);
  let error = $state('');

  const noun = $derived(PERIODS[every].noun);
  const savedEvery = $derived(app.settings.allowanceEvery || 'monthly');
  const expected = $derived(convertAmount(app.settings.monthlyIncome, savedEvery, every));

  function add() {
    const value = changing ? parseFloat(amount) : expected;
    if (!(value > 0)) error = 'Enter an amount greater than zero.';
    else if (!wallet) error = 'Choose a wallet.';
    else {
      setAllowanceEvery(every);
      receiveAllowance(allowanceKey(every), value, wallet, every);
      if (mute) updateSettings({ allowanceMuted: true });
    }
  }

  function none() {
    const key = allowanceKey(every);
    setAllowanceEvery(every);
    updateSettings({ allowanceConfirmed: key, allowanceNone: key, allowanceMuted: mute });
  }

  function close() {
    if (mute) updateSettings({ allowanceMuted: true });
    else onLater();
  }
</script>

<Modal title="Your allowance" onClose={close}>
  <div style="font-size:12.5px;font-weight:650;margin-bottom:6px">How often do you get it?</div>
  <div class="seg" style="width:100%;margin-bottom:14px">
    {#each Object.entries(PERIODS) as [id, p]}
      <button class={every === id ? 'on' : ''} aria-pressed={every === id} onclick={() => (every = id)} style="flex:1">{p.label}</button>
    {/each}
  </div>

  {#if changing}
    <div class="field">
      <label for="na">Allowance amount</label>
      <input id="na" class="input" type="number" min="0" step="0.01" placeholder="0.00" bind:value={amount} />
    </div>
  {:else}
    <div class="flex between wrap" style="margin-bottom:14px">
      <span>
        Add <b>{fmt(expected, code)}</b> for this {noun}?
        {#if every !== savedEvery}
          <small class="muted">Converted from {fmt(app.settings.monthlyIncome, code)} every {PERIODS[savedEvery].noun}.</small>
        {/if}
      </span>
      <button class="btn btn-sm" onclick={() => (changing = true)}>No, change it</button>
    </div>
  {/if}

  <WalletPicker bind:value={wallet} label="Which wallet should it go to?" />
  {#if error}<div style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}

  <button class="btn btn-primary" style="width:100%;justify-content:center" onclick={add}>
    {changing ? 'Add this amount' : 'Yes, add it'}
  </button>
  <button class="btn btn-ghost" style="width:100%;justify-content:center;margin-top:6px" onclick={none}>
    I have no set allowance for this {noun}
  </button>

  <label class="flex" style="gap:8px;margin-top:14px;font-size:12.5px">
    <input type="checkbox" bind:checked={mute} />
    <span class="muted">Don't ask me about my allowance again</span>
  </label>
</Modal>