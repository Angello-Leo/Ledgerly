<script>
  import { app } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import FlowFilter from '../components/FlowFilter.svelte';
  import TxList from '../components/TxList.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { fmt } from '../format.js';
  import { allCategories, cat } from '../categories.js';
  import { inMonth, isExpense, isIncome } from '../analytics.js';
  import { allWallets, usesWallet } from '../wallets.js';
  import { todayKey, monthLabel, addMonths, formatDate } from '../date.js';

  let { onAdd } = $props();

  let viewKey = $state(todayKey());
  let query = $state('');
  let catFilter = $state('all');
  let walletFilter = $state('all');
  let flow = $state('all'); // all, money in or money out

  const code = $derived(app.settings.currency || 'PHP');
  const monthTx = $derived(
    app.transactions.filter((t) => inMonth(t, viewKey) && (walletFilter === 'all' || usesWallet(t, walletFilter)))
  );
  const filtered = $derived(
    monthTx
      .filter((t) => (flow === 'all' ? true : flow === 'in' ? isIncome(t) : isExpense(t)))
      .filter((t) => (catFilter === 'all' ? true : t.category === catFilter))
      .filter((t) =>
        query
          ? (t.note || '').toLowerCase().includes(query.toLowerCase()) ||
            cat(t.category).label.toLowerCase().includes(query.toLowerCase())
          : true
      )
      .slice()
      .sort((a, b) => b.date - a.date)
  );
  const total = $derived(monthTx.filter(isExpense).reduce((s, t) => s + t.amount, 0));
  const income = $derived(monthTx.filter(isIncome).reduce((s, t) => s + t.amount, 0));
</script>

<div class="topbar">
  <div>
    <h1>Expenses</h1>
    <div class="sub">Every transaction, one place.</div>
  </div>
  <button class="btn btn-primary" onclick={() => onAdd()}>
    <Icon name="plus" size={16} /> Add expense
  </button>
</div>

<div class="card card-pad" style="margin-bottom:16px">
  <div class="flex between wrap" style="gap:12px">
    <div class="flex" style="gap:6px">
      <button class="btn btn-icon btn-ghost" onclick={() => (viewKey = addMonths(viewKey, -1))} aria-label="Previous month">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>
      </button>
      <div style="min-width:150px;text-align:center;font-weight:650">{monthLabel(viewKey)}</div>
      <button class="btn btn-icon btn-ghost" onclick={() => (viewKey = addMonths(viewKey, 1))} aria-label="Next month">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
      </button>
    </div>
    <div class="flex" style="gap:10px;flex-wrap:wrap">
      <select class="select" style="width:auto" aria-label="Wallet" bind:value={walletFilter}>
        <option value="all">All wallets</option>
        {#each allWallets() as w}<option value={w.id}>{w.label}</option>{/each}
      </select>
      <select class="select" style="width:auto" bind:value={catFilter}>
        <option value="all">All categories</option>
        {#each allCategories() as c}<option value={c.id}>{c.label}</option>{/each}
      </select>
      <input class="input" style="flex:1;min-width:150px" type="search" placeholder="Search note…" bind:value={query} />
    </div>
  </div>
  <div style="margin-top:12px"><FlowFilter bind:value={flow} /></div>
  <div class="hr"></div>
  <div class="flex between" style="font-size:13px">
    <span class="muted">{filtered.length} transaction{filtered.length === 1 ? '' : 's'} in {monthLabel(viewKey)}</span>
    <span><b>{fmt(total, code)}</b> <span class="muted">spent · {fmt(income, code)} money in</span></span>
  </div>
</div>

<div class="card card-pad">
  {#if filtered.length}
    <TxList items={filtered} {code} onEdit={onAdd} />
  {:else}
    <EmptyState title="No transactions this month" sub="Try a different month, or add one." icon="list" />
  {/if}
</div>
