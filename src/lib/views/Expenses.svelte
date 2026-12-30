<script>
  import { app, updateSettings } from '../store.svelte.js';
  import Modal from '../components/Modal.svelte';
  import WalletPicker from '../components/WalletPicker.svelte';
  import WalletFilter from '../components/WalletFilter.svelte';
  import { inWallet } from '../walletStats.js';
  import Icon from '../components/Icon.svelte';
  import Calendar from '../components/Calendar.svelte';
  import SafeToSpend from '../components/SafeToSpend.svelte';
  import TxList from '../components/TxList.svelte';
  import { fmt } from '../format.js';
  import { allCategories, cat } from '../categories.js';
  import { inMonth, isExpense } from '../analytics.js';
  import { todayKey, monthKey, monthLabel, addMonths, formatDate } from '../date.js';

  let { onAdd } = $props();

  // This page is only about what you spent: one month at a time, or one day.
  let viewKey = $state(todayKey());
  let picked = $state(null);
  let calendarOpen = $state(false);
  let query = $state('');
  let catFilter = $state('all');

  const code = $derived(app.settings.currency || 'PHP');
  let walletId = $state('all');
  const allExpenses = $derived(app.transactions.filter(isExpense));
  const expenses = $derived(walletId === 'all' ? allExpenses : allExpenses.filter((t) => inWallet(t, walletId)));
  const searching = $derived(query.trim() !== '');
  const period = $derived(searching ? 'all months' : picked ? formatDate(picked) : monthLabel(viewKey));

  // Searching looks through every month, not just the one on screen.
  const filtered = $derived.by(() => {
    const q = query.trim().toLowerCase();
    return expenses
      .filter((t) => {
        if (q) return true;
        if (picked) return new Date(t.date).toDateString() === new Date(picked).toDateString();
        return inMonth(t, viewKey);
      })
      .filter((t) => catFilter === 'all' || t.category === catFilter)
      .filter((t) => !q || (t.note || '').toLowerCase().includes(q) || cat(t.category).label.toLowerCase().includes(q))
      .sort((a, b) => b.date - a.date);
  });
  const spent = $derived(filtered.reduce((s, t) => s + t.amount, 0));

  const days = $derived.by(() => {
    const out = new Map();
    for (const t of filtered) {
      const label = formatDate(t.date);
      if (!out.has(label)) out.set(label, []);
      out.get(label).push(t);
    }
    return [...out];
  });

  // Your own shortcuts, plus suggestions for expenses you have logged at least 3 times.
  const shortcuts = $derived(app.settings.shortcuts || []);
  const hidden = $derived(app.settings.hiddenQuick || []);
  const keyOf = (t) => `${(t.note || '').toLowerCase()}|${t.category}|${t.amount}`;
  const suggestions = $derived.by(() => {
    const saved = new Set(shortcuts.map(keyOf));
    const seen = new Map();
    for (const t of [...allExpenses].sort((a, b) => b.date - a.date)) {
      if (['debt', 'subscriptions'].includes(t.category)) continue;
      const key = keyOf(t);
      if (seen.has(key)) seen.get(key).times++;
      else seen.set(key, { key, times: 1, amount: t.amount, category: t.category, wallet: t.wallet, note: t.note || '' });
    }
    return [...seen.values()]
      .filter((q) => q.times >= 3 && !saved.has(q.key) && !hidden.includes(q.key))
      .sort((a, b) => b.times - a.times)
      .slice(0, 4);
  });

  let managing = $state(false);
  let draft = $state(null);
  let error = $state('');

  function newShortcut() {
    error = '';
    draft = { note: '', amount: '', category: 'food', wallet: '' };
  }

  function addShortcut(e) {
    e.preventDefault();
    const amount = parseFloat(draft.amount);
    if (!draft.note.trim()) error = 'Enter a name.';
    else if (!(amount > 0)) error = 'Enter an amount greater than zero.';
    else {
      updateSettings({ shortcuts: [...shortcuts, { ...draft, id: 's_' + Date.now().toString(36), note: draft.note.trim(), amount }] });
      draft = null;
    }
  }

  const removeShortcut = (id) => updateSettings({ shortcuts: shortcuts.filter((q) => q.id !== id) });
  const hide = (key) => updateSettings({ hiddenQuick: [...hidden, key] });

  function moveMonth(n) {
    viewKey = addMonths(viewKey, n);
    picked = null;
  }

  function pick(day) {
    picked = day;
    viewKey = monthKey(day);
    calendarOpen = false;
  }
</script>

<div class="topbar">
  <div>
    <h1>Expenses</h1>
    <div class="sub">What you spent, day by day</div>
  </div>
  <button class="btn btn-primary" onclick={() => onAdd()}>
    <Icon name="plus" size={16} /> Add expense
  </button>
</div>

<SafeToSpend />

<div class="card card-pad spend-head">
  {#if searching}
    <b>Searching all months</b>
  {:else}
    <div class="month-nav">
      <button class="btn btn-icon btn-ghost" onclick={() => moveMonth(-1)} aria-label="Previous month">‹</button>
      <button class="btn btn-ghost" aria-expanded={calendarOpen} aria-label="Pick a day" onclick={() => (calendarOpen = !calendarOpen)}>
        <b>{period}</b>
        <Icon name="calendar" size={16} />
      </button>
      <button class="btn btn-icon btn-ghost" onclick={() => moveMonth(1)} aria-label="Next month">›</button>
    </div>
  {/if}

  {#if calendarOpen && !searching}
    <Calendar {picked} transactions={expenses} onPick={pick} spentOnly />
  {/if}

  <div>
    <div class="muted" style="font-size:12.5px">Spent</div>
    <div class="mono spend-total">{fmt(spent, code)}</div>
    <div class="muted" style="font-size:12.5px">{filtered.length} expense{filtered.length === 1 ? '' : 's'}</div>
  </div>

  {#if picked && !searching}
    <button class="btn btn-sm" onclick={() => (picked = null)}>Show whole month</button>
  {/if}
</div>

<div class="card card-pad quick-card">
  <div class="card-head">
    <div class="card-title">Add again</div>
    <div class="flex" style="gap:6px">
      {#if shortcuts.length || suggestions.length}
        <button class="btn btn-sm btn-ghost" aria-pressed={managing} onclick={() => (managing = !managing)}>{managing ? 'Done' : 'Remove'}</button>
      {/if}
      <button class="btn btn-sm" onclick={newShortcut}><Icon name="plus" size={14} /> New</button>
    </div>
  </div>
  <div class="quick-row">
    {#each shortcuts as q (q.id)}
      <button class="btn btn-sm" onclick={() => (managing ? removeShortcut(q.id) : onAdd(null, q))} aria-label={managing ? `Remove ${q.note}` : null}>
        {q.note} · {fmt(q.amount, code)}{managing ? ' ✕' : ''}
      </button>
    {/each}
    {#each suggestions as q (q.key)}
      <button class="btn btn-sm suggested" onclick={() => (managing ? hide(q.key) : onAdd(null, q))} aria-label={managing ? `Remove ${q.note || cat(q.category).label}` : null}>
        {q.note || cat(q.category).label} · {fmt(q.amount, code)}{managing ? ' ✕' : ''}
      </button>
    {/each}
  </div>
  <div class="muted" style="font-size:12px">
    {shortcuts.length || suggestions.length ? 'Dashed buttons are suggestions from what you log often.' : 'Create a button for something you buy often.'}
  </div>
</div>

<WalletFilter bind:value={walletId} />

<div class="spend-find">
  <input class="input" type="search" placeholder="Search…" aria-label="Search" bind:value={query} />
  <select class="select" aria-label="Category" bind:value={catFilter}>
    <option value="all">All categories</option>
    {#each allCategories() as c}<option value={c.id}>{c.label}</option>{/each}
  </select>
</div>

{#each days as [day, items] (day)}
  {@render group(day, items)}
{:else}
  <div class="card card-pad muted" style="text-align:center">No spending to show here.</div>
{/each}

{#snippet group(day, items)}
  <div class="card card-pad" style="margin-bottom:12px">
    <div class="flex between" style="font-size:13px">
      <b>{day}</b>
      <span class="muted">{fmt(items.reduce((s, t) => s + t.amount, 0), code)}</span>
    </div>
    <TxList {items} {code} onEdit={onAdd} />
  </div>
{/snippet}

{#if draft}
  <Modal title="New quick button" onClose={() => (draft = null)}>
    <form onsubmit={addShortcut} novalidate>
      <div class="field">
        <label for="qn">Name</label>
        <input id="qn" class="input" type="text" maxlength="40" placeholder="e.g. Jeepney fare" bind:value={draft.note} />
      </div>
      <div class="field">
        <label for="qa">Amount</label>
        <input id="qa" class="input" type="number" inputmode="decimal" min="0" step="0.01" bind:value={draft.amount} />
      </div>
      <div class="field">
        <label for="qc">Category</label>
        <select id="qc" class="select" bind:value={draft.category}>
          {#each allCategories().filter((c) => !['subscriptions', 'debt'].includes(c.id)) as c}<option value={c.id}>{c.label}</option>{/each}
        </select>
      </div>
      <WalletPicker bind:value={draft.wallet} label="Usual wallet (optional)" />
      {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
      <button class="btn btn-primary" type="submit" style="width:100%;justify-content:center">Save button</button>
    </form>
  </Modal>
{/if}
