<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import Modal from './Modal.svelte';
  import WalletPicker from './WalletPicker.svelte';
  import { addTransaction } from '../store.svelte.js';

  let { onClose } = $props();

  const d = new Date();
  let amount = $state('');
  let wallet = $state('');
  let date = $state(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  let note = $state('');
  let error = $state('');

  function submit(e) {
    e.preventDefault();
    const value = parseFloat(amount);
    if (!(value > 0)) error = 'Enter an amount greater than zero.';
    else if (!wallet) error = 'Choose a wallet.';
    else if (!date) error = 'Pick a date.';
    else {
      const [y, m, day] = date.split('-').map(Number);
      addTransaction({ type: 'income', category: 'funds', amount: value, wallet, note, date: new Date(y, m - 1, day, 12).getTime() });
      onClose();
    }
  }
</script>

<Modal title="Add funds" {onClose}>
  <p class="muted" style="font-size:13.5px;margin:0 0 14px">For money besides your allowance, like a bonus or a gift.</p>
  <form onsubmit={submit} novalidate>
    <div class="field">
      <label for="fa">Amount</label>
      <input id="fa" class="input" type="number" min="0" step="0.01" placeholder="0.00" bind:value={amount} />
    </div>
    <WalletPicker bind:value={wallet} label="Add to which wallet?" />
    <div class="field">
      <label for="fd">Date</label>
      <input id="fd" class="input" type="date" bind:value={date} />
    </div>
    <div class="field">
      <label for="fn">Additional notes (optional)</label>
      <input id="fn" class="input" type="text" placeholder="e.g. Christmas money from Mama" bind:value={note} />
    </div>
    {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
    <button class="btn btn-primary" type="submit" style="width:100%;justify-content:center">Add funds</button>
  </form>
</Modal>
