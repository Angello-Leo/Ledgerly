<script>
  import { app, setPeriod } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import TxList from '../components/TxList.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { fmt, pct } from '../format.js';
  import { PERIODS, periodOf, periodRange, sumRange } from '../period.js';
  import { totalBudget, isBudgeted } from '../analytics.js';
  import { totalOf } from '../debts.js';
  import { goalProgress } from '../goals.js';
  import { goalsOpen } from '../launch.svelte.js';
  import AddFundsModal from '../components/AddFundsModal.svelte';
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
    sumRange(app.transactions.filter((t) => isBudgeted(app.budgets, t.category)), range)
  );
  const left = $derived(budget - budgetSpent);
  const used = $derived(budget > 0 ? budgetSpent / budget : 0);
  // One colour and one sentence, so the bar is easy to read.
  const status = $derived.by(() => {
    if (used > 1) return { color: 'var(--bad)', text: 'You have gone over your budget.' };
    if (used === 1) return { color: 'var(--warn)', text: 'You have used all of your budget.' };
    if (left > total) return { color: 'var(--warn)', text: `You only have ${fmt(total, code)}, less than what is left in your budget.` };
    if (used >= 0.8) return { color: 'var(--warn)', text: 'Careful, you are close to your limit.' };
    return { color: 'var(--good)', text: 'You are within your budget.' };
  });
  let walletFilter = $state('all');
  let editWallets = $state(false);
  let addFunds = $state(false);
  const wallets = $derived(allWallets().map((w) => ({ ...w, balance: balanceOf(w.id) })));
  const total = $derived(wallets.reduce((s, w) => s + w.balance, 0));
  const iOwe = $derived(totalOf('owe'));
  const owedToMe = $derived(totalOf('owed'));
  const goal = $derived(app.settings.goal ? goalProgress(app.settings.goal, app.transactions) : null);
  const goalNoun = $derived(app.settings.goal?.every === 'weekly' ? 'week' : 'month');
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

{#if goal && goalsOpen()}
  <a href="#/goals" class="card card-pad flex between wrap" style="gap:8px;margin-bottom:16px;color:var(--text)">
    <b>Savings streak: {goal.streak} {goalNoun}{goal.streak === 1 ? '' : 's'}</b>
    <span class="muted">Goal {Math.round(goal.share * 100)}% saved</span>
  </a>
{/if}

<div class="card card-pad stat">
  <div class="label">Total money</div>
  <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px">
    <div class="value" style="font-size:38px;color:{total < 0 ? 'var(--bad)' : 'var(--text)'}">{fmt(total, code)}</div>
    <span style="display:inline-flex;gap:10px">
    {#if iOwe > 0}
      <a href="#/debts" style="color:var(--bad);font-weight:700;font-size:16px;white-space:nowrap" aria-label="You owe {fmt(iOwe, code)}">(−{fmt(iOwe, code)})</a>
    {/if}
    {#if owedToMe > 0}
      <a href="#/debts" style="color:var(--good);font-weight:700;font-size:16px;white-space:nowrap" aria-label="Owed to you {fmt(owedToMe, code)}">(+{fmt(owedToMe, code)})</a>
    {/if}
    </span>
  </div>
  <div class="hr"></div>
  {#if budget > 0}
    <div class="flex between wrap">
      <b style="font-size:14px">Budget this {period.noun}</b>
      <span style="font-size:14px;color:{left < 0 ? 'var(--bad)' : 'var(--text)'}">
        {left < 0 ? `Over by ${fmt(-left, code)}` : `${fmt(left, code)} left`} of {fmt(budget, code)}
      </span>
    </div>
    <div class="bar mt-s" role="progressbar" aria-label="Budget used" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.min(100, Math.round(used * 100))}>
      <span style="width:{pct(Math.min(1, used))};background:{status.color}"></span>
    </div>
    <div class="flex between wrap mt-s" style="font-size:13px;gap:6px">
      <span style="color:{status.color};font-weight:650">{status.text}</span>
      <span class="muted">{Math.round(used * 100)}% used</span>
    </div>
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
    <div class="flex wrap" style="gap:8px">
      <button class="btn btn-sm btn-primary" onclick={() => (addFunds = true)}><Icon name="plus" size={14} /> Add funds</button>
      <button class="btn btn-sm" onclick={() => (editWallets = true)}><Icon name="edit" size={14} /> Edit wallets</button>
    </div>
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

{#if addFunds}
  <AddFundsModal onClose={() => (addFunds = false)} />
{/if}
