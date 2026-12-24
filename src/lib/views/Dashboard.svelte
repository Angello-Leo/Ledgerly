<script>
  import { app, setPeriod } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import TxList from '../components/TxList.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { fmt, pct } from '../format.js';
  import { PERIODS, periodOf, periodRange, sumRange } from '../period.js';
  import { totalBudget } from '../analytics.js';
  import Modal from '../components/Modal.svelte';
  import WalletSettings from '../components/WalletSettings.svelte';
  import { allWallets, balanceOf, usesWallet } from '../wallets.js';
  import { todayKey, monthLabel, shortDate } from '../date.js';

  let { onAdd } = $props();

  const code = $derived(app.settings.currency || 'PHP');
  const period = $derived(periodOf(app.settings));
  const range = $derived(periodRange(app.settings.budgetPeriod));
  const rangeLabel = $derived(
    app.settings.budgetPeriod === 'weekly' ? `${shortDate(range.start)} – ${shortDate(range.end)}` : monthLabel(todayKey())
  );
  const spent = $derived(sumRange(app.transactions, range));
  // The budget only counts categories that have a limit, the same as the Budget page.
  const budget = $derived(totalBudget(app.budgets));
  const budgetSpent = $derived(
    sumRange(app.transactions.filter((t) => app.budgets[t.category] > 0), range)
  );
  const left = $derived(budget - budgetSpent);
  let walletFilter = $state('all');
  let editWallets = $state(false);
  const wallets = $derived(allWallets().map((w) => ({ ...w, balance: balanceOf(w.id) })));
  const total = $derived(wallets.reduce((s, w) => s + w.balance, 0));
  const recent = $derived(
    app.transactions
      .filter((t) => walletFilter === 'all' || usesWallet(t, walletFilter))
      .sort((a, b) => b.date - a.date)
      .slice(0, 5)
  );
</script>

<div class="topbar">
  <div>
    <h1>Dashboard</h1>
    <div class="sub">{rangeLabel}</div>
  </div>
  <div class="flex" style="gap:10px;flex-wrap:wrap">
    <div class="seg">
      {#each Object.entries(PERIODS) as [id, p]}
        <button class={period === p ? 'on' : ''} onclick={() => setPeriod(id)}>{p.label}</button>
      {/each}
    </div>
    <button class="btn btn-primary" onclick={() => onAdd()}>
      <Icon name="plus" size={16} /> Add expense
    </button>
  </div>
</div>

<div class="card card-pad stat">
  <div class="label">Total money</div>
  <div class="value" style="font-size:38px;color:{total < 0 ? 'var(--bad)' : 'var(--text)'}">{fmt(total, code)}</div>
  <div class="hr"></div>
  {#if budget > 0}
    <div class="flex between wrap">
      <b style="font-size:14px">Budget this {period.noun}</b>
      <span style="font-size:14px;color:{left < 0 ? 'var(--bad)' : 'var(--text)'}">
        {left < 0 ? `Over by ${fmt(-left, code)}` : `${fmt(left, code)} left`} of {fmt(budget, code)}
      </span>
    </div>
    <div class="bar mt-s">
      <span style="width:{pct(Math.min(1, budgetSpent / budget))};background:{left < 0 ? 'var(--bad)' : 'var(--brand)'}"></span>
    </div>
    {#if left > total}
      <div class="mt-s" style="font-size:13px;color:var(--warn)">Your budget left is more than the money you have.</div>
    {/if}
  {:else}
    <div class="muted" style="font-size:13.5px">
      No budget yet. <a href="#/budget" style="color:var(--brand-strong)">Set one</a>
    </div>
  {/if}
  <div class="muted mt-s" style="font-size:13px">Total spent this {period.noun}: {fmt(spent, code)}</div>
</div>

<div class="card card-pad mt">
  <div class="card-head">
    <div class="card-title">Wallets</div>
    <button class="btn btn-sm" onclick={() => (editWallets = true)}><Icon name="edit" size={14} /> Edit wallets</button>
  </div>
  <div class="flex wrap" style="gap:10px">
    {#each [{ id: 'all', label: 'All wallets', balance: total }, ...wallets] as w (w.id)}
      <button
        class="btn"
        style="flex:1;min-width:130px;flex-direction:column;align-items:flex-start;gap:2px;{walletFilter === w.id ? 'border-color:var(--brand);background:var(--brand-soft)' : ''}"
        aria-pressed={walletFilter === w.id}
        onclick={() => (walletFilter = w.id)}
      >
        <span class="muted" style="font-size:12px">{w.label}</span>
        <span style="font-size:18px">{fmt(w.balance, code)}</span>
      </button>
    {/each}
  </div>
</div>

<div class="card card-pad mt">
  <div class="card-head">
    <div class="card-title">Recent transactions</div>
    <a class="card-sub" style="color:var(--brand-strong)" href="#/expenses">View all</a>
  </div>
  {#if recent.length}
    <TxList items={recent} {code} onEdit={onAdd} />
  {:else}
    <EmptyState title="No transactions here" sub="Add one to start tracking." icon="wallet" />
  {/if}
</div>

{#if editWallets}
  <Modal title="Edit wallets" onClose={() => (editWallets = false)}>
    <WalletSettings />
  </Modal>
{/if}
