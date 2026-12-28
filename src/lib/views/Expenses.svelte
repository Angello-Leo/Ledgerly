<script>
  import { app } from '../store.svelte.js';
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
  const expenses = $derived(app.transactions.filter(isExpense));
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

  // Expenses you log often, ready to repeat with one tap.
  const quick = $derived.by(() => {
    const seen = new Map();
    for (const t of [...expenses].sort((a, b) => b.date - a.date)) {
      if (['debt', 'subscriptions'].includes(t.category)) continue;
      const key = `${(t.note || '').toLowerCase()}|${t.category}|${t.amount}`;
      if (seen.has(key)) seen.get(key).times++;
      else seen.set(key, { key, times: 1, amount: t.amount, category: t.category, wallet: t.wallet, note: t.note || '' });
    }
    return [...seen.values()].sort((a, b) => b.times - a.times).slice(0, 4);
  });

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

{#if quick.length}
  <div class="quick-row" aria-label="Quick add">
    <span class="muted">Add again:</span>
    {#each quick as q (q.key)}
      <button class="btn btn-sm" onclick={() => onAdd(null, q)}>
        {q.note || cat(q.category).label} · {fmt(q.amount, code)}
      </button>
    {/each}
  </div>
{/if}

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
