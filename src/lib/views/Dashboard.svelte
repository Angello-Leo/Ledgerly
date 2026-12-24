<script>
  import { app, setPeriod } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import TxList from '../components/TxList.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { fmt, pct } from '../format.js';
  import { PERIODS, periodOf, periodRange, sumRange, allowanceKey } from '../period.js';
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
  // The saved allowance, converted to the week or month shown (unless you said you have none).
  const expected = $derived.by(() => {
    const every = app.settings.allowanceEvery || 'monthly';
    if (app.settings.allowanceNone === allowanceKey(every)) return 0;
    return ((app.settings.monthlyIncome || 0) * PERIODS[every].perMonth) / period.perMonth;
  });
  const allowance = $derived(expected || sumRange(app.transactions, range, 'income'));
  const budget = $derived(totalBudget(app.budgets));
  // What you can still spend: your budget if you set one, otherwise your allowance.
  const limit = $derived(budget || allowance);
  const left = $derived(limit - spent);
  const used = $derived(limit > 0 ? spent / limit : 0);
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
  <div class="label">{left < 0 ? 'Over by' : 'Left to spend'} this {period.noun}</div>
  <div class="value" style="font-size:38px;color:{left < 0 ? 'var(--bad)' : 'var(--text)'}">{fmt(Math.abs(left), code)}</div>
  <div class="bar mt">
    <span style="width:{pct(Math.min(1, used))};background:{left < 0 ? 'var(--bad)' : 'var(--brand)'}"></span>
  </div>
  <div class="flex between wrap mt-s muted" style="font-size:13px">
    <span>Spent {fmt(spent, code)}</span>
    <span>{budget ? 'Budget' : 'Allowance'} {fmt(limit, code)}</span>
  </div>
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
