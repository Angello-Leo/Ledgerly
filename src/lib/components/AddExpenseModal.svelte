<script>
  import { onMount, untrack } from 'svelte';
  import Modal from './Modal.svelte';
  import Icon from './Icon.svelte';
  import CategoryForm from './CategoryForm.svelte';
  import { allCategories } from '../categories.js';
  import WalletPicker from './WalletPicker.svelte';
  import { addTransaction, updateTransaction } from '../store.svelte.js';

  let { expense = null, preset = null, onClose } = $props();

  const isoToday = (ts) => {
    const d = ts ? new Date(ts) : new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  // Capture mount-time values once. This modal remounts on every open, so
  // initializing state from the prop at mount is exactly what we want — no
  // need to stay in sync with the prop later.
  const initial = untrack(() => ({
    type: expense?.type || 'expense',
    amount: expense ? String(expense.amount) : preset ? String(preset.amount) : '',
    category: expense && expense.type === 'expense' ? expense.category : preset?.category || 'food',
    wallet: expense ? expense.wallet || 'cash' : preset?.wallet || '',
    toWallet: expense?.toWallet || '',
    date: isoToday(expense ? expense.date : Date.now()),
    note: expense ? expense.note || '' : preset?.note || ''
  }));

  let type = $state(initial.type);
  let amount = $state(initial.amount);
  let category = $state(initial.category);
  let date = $state(initial.date);
  let note = $state(initial.note);
  let error = $state('');
  let wallet = $state(initial.wallet);
  let toWallet = $state(initial.toWallet);
  let fee = $state('');
  let adding = $state(false);

  onMount(() => {
    // Focus the amount field when the modal opens.
    document.getElementById('amt')?.focus();
  });

  function chooseCategory(e) {
    if (e.target.value !== '__new') {
      category = e.target.value;
      return;
    }
    e.target.value = category;
    adding = true;
  }

  function submit() {
    if (adding && type === 'expense') {
      error = 'Save or cancel the new category first.';
      return;
    }
    const amt = parseFloat(amount);
    if (!(amt > 0)) {
      error = 'Enter an amount greater than zero.';
      return;
    }
    if (!date) {
      error = 'Pick a date.';
      return;
    }
    const [y, m, d] = date.split('-').map(Number);
    const ts = new Date(y, m - 1, d, 12, 0, 0, 0).getTime();
    if (!wallet || (type === 'transfer' && !toWallet)) {
      error = 'Choose a wallet.';
      return;
    }
    if (type === 'transfer' && wallet === toWallet) {
      error = 'Pick two different wallets.';
      return;
    }
    const payload = {
      type,
      amount: amt,
      // Editing money in keeps what it was: allowance or added funds.
      category: type === 'expense' ? category : type === 'income' ? expense.category : type,
      wallet,
      toWallet: type === 'transfer' ? toWallet : null,
      date: ts,
      note
    };
    if (expense) updateTransaction(expense.id, payload);
    else addTransaction(payload);
    // A transfer fee is money spent, so it is saved as its own expense.
    const charge = parseFloat(fee);
    if (!expense && type === 'transfer' && charge > 0) {
      addTransaction({ type: 'expense', amount: charge, category: 'bills', wallet, date: ts, note: 'Transfer fee' });
    }
    onClose();
  }
</script>

<Modal title={expense ? 'Edit transaction' : 'Add transaction'} onClose={onClose}>
  {#if initial.type !== 'income'}
    <div class="seg" style="width:100%;margin-bottom:16px">
      <button class={type === 'expense' ? 'on' : ''} onclick={() => (type = 'expense')} style="flex:1">Expense</button>
      <button class={type === 'transfer' ? 'on' : ''} onclick={() => (type = 'transfer')} style="flex:1">Transfer</button>
    </div>
  {/if}

  <div class="field">
    <label for="amt">Amount</label>
    <input id="amt" class="input" type="number" min="0" step="0.01" placeholder="0.00" bind:value={amount} />
  </div>

  <WalletPicker
    bind:value={wallet}
    label={type === 'transfer' ? 'From which wallet?' : type === 'income' ? 'Add to which wallet?' : 'Which wallet will you use?'}
  />
  {#if type === 'transfer'}
    <WalletPicker bind:value={toWallet} label="To which wallet?" />
  {/if}
  {#if type === 'transfer' && !expense}
    <div class="field">
      <label for="fee">Fee (optional)</label>
      <input id="fee" class="input" type="number" min="0" step="0.01" placeholder="0.00" bind:value={fee} />
    </div>
  {/if}

  <div class="row">
    {#if type === 'expense'}
      <div class="field">
        <label for="cat">Category</label>
        <select id="cat" class="select" value={category} onchange={chooseCategory}>
          <!-- Subscriptions and debt payments are added from their own tabs. -->
          {#each allCategories().filter((c) => !['subscriptions', 'debt'].includes(c.id) || initial.category === c.id) as c}
            <option value={c.id}>{c.label}</option>
          {/each}
          <option value="__new">+ Add a new category…</option>
        </select>
      </div>
    {/if}
    <div class="field">
      <label for="dt">Date</label>
      <input id="dt" class="input" type="date" bind:value={date} />
    </div>
  </div>

  {#if adding && type === 'expense'}
    <div class="field">
      <CategoryForm onAdded={(id) => { category = id; adding = false; error = ''; }} onCancel={() => { adding = false; error = ''; }} />
    </div>
  {/if}

  <div class="field">
    <label for="note">Additional notes (optional)</label>
    <input id="note" class="input" type="text" placeholder={type === 'income' ? 'e.g. From Mama' : 'e.g. Lunch at the canteen'} bind:value={note} />
  </div>

  {#if error}<div class="muted" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}

  <div class="flex between" style="margin-top:6px">
    <button class="btn btn-ghost" onclick={onClose}>Cancel</button>
    <button class="btn btn-primary" onclick={submit}>
      <Icon name="check" size={16} />
      {expense ? 'Save changes' : 'Add transaction'}
    </button>
  </div>
</Modal>
