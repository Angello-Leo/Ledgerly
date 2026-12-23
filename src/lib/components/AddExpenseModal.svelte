<script>
  import { onMount, untrack } from 'svelte';
  import Modal from './Modal.svelte';
  import Icon from './Icon.svelte';
  import CategoryForm from './CategoryForm.svelte';
  import { allCategories } from '../categories.js';
  import { addTransaction, updateTransaction } from '../store.svelte.js';

  let { expense = null, onClose } = $props();

  const isoToday = (ts) => {
    const d = ts ? new Date(ts) : new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  // Capture mount-time values once. This modal remounts on every open, so
  // initializing state from the prop at mount is exactly what we want — no
  // need to stay in sync with the prop later.
  const initial = untrack(() => ({
    type: expense?.type || 'expense',
    amount: expense ? String(expense.amount) : '',
    category: expense && expense.type !== 'income' ? expense.category : 'food',
    date: isoToday(expense ? expense.date : Date.now()),
    note: expense ? expense.note || '' : ''
  }));

  let type = $state(initial.type);
  let amount = $state(initial.amount);
  let category = $state(initial.category);
  let date = $state(initial.date);
  let note = $state(initial.note);
  let error = $state('');
  let adding = $state(false);

  onMount(() => {
    // Focus the amount field when the modal opens.
    document.getElementById('amt')?.focus();
  });

  function submit() {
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
    const payload = { type, amount: amt, category: type === 'income' ? 'income' : category, date: ts, note };
    if (expense) updateTransaction(expense.id, payload);
    else addTransaction(payload);
    onClose();
  }
</script>

<Modal title={expense ? 'Edit transaction' : 'Add transaction'} onClose={onClose}>
  <div class="seg" style="width:100%;margin-bottom:16px">
    <button class={type === 'expense' ? 'on' : ''} onclick={() => (type = 'expense')} style="flex:1">Expense</button>
    <button class={type === 'income' ? 'on' : ''} onclick={() => (type = 'income')} style="flex:1">Allowance</button>
  </div>

  <div class="field">
    <label for="amt">Amount</label>
    <input id="amt" class="input" type="number" min="0" step="0.01" placeholder="0.00" bind:value={amount} />
  </div>

  <div class="row">
    {#if type === 'expense'}
      <div class="field">
        <label for="cat">Category</label>
        <select id="cat" class="select" bind:value={category}>
          {#each allCategories() as c}
            <option value={c.id}>{c.label}</option>
          {/each}
        </select>
        <button class="btn btn-ghost btn-sm" type="button" onclick={() => (adding = !adding)}>+ New category</button>
      </div>
    {/if}
    <div class="field">
      <label for="dt">Date</label>
      <input id="dt" class="input" type="date" bind:value={date} />
    </div>
  </div>

  {#if adding && type === 'expense'}
    <div class="field">
      <CategoryForm onAdded={(id) => { category = id; adding = false; }} />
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
