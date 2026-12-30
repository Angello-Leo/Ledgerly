<script>
  import { untrack } from 'svelte';
  import { app } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import Calendar from '../components/Calendar.svelte';
  import FlowFilter from '../components/FlowFilter.svelte';
  import TxList from '../components/TxList.svelte';
  import Donut from '../components/Donut.svelte';
  import SavingsChart from '../components/SavingsChart.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { fmt, pct } from '../format.js';
  import { shortDate, formatDate } from '../date.js';
  import { VIEWS, sumRange } from '../period.js';
  import { history } from '../history.js';
  import { cat } from '../categories.js';
  import WalletFilter from '../components/WalletFilter.svelte';
  import { allWallets } from '../wallets.js';
  import { walletTotals, inWallet } from '../walletStats.js';

  let { onAdd } = $props();

  // Only changes what you see here, not your budget plan.
  let view = $state(untrack(() => app.settings.budgetPeriod || 'monthly'));

  const code = $derived(app.settings.currency || 'PHP');
  const noun = $derived(VIEWS[view].noun);
  // The calendar, and the single day chosen on it (null = no day chosen).
  let calendarOpen = $state(false);
  let picked = $state(null);
  const anchor = $derived(picked ? new Date(picked) : new Date());
  const dayRange = $derived(picked ? { start: picked, end: new Date(picked).setHours(23, 59, 59, 999) } : null);
  const dayItems = $derived(
    dayRange
      ? app.transactions.filter((t) => t.date >= dayRange.start && t.date <= dayRange.end).sort((a, b) => b.date - a.date)
      : []
  );

  let flow = $state('all');
  let walletId = $state('all');
  const shownItems = $derived(
    dayItems.filter((t) => (flow === 'all' ? true : flow === 'in' ? t.type === 'income' : t.type === 'expense'))
  );

  function pick(day) {
    picked = day;
    calendarOpen = false;
  }
  const COLORS = ['#22c55e', '#3b82f6', '#f97316', '#a855f7', '#ec4899', '#14b8a6', '#eab308', '#64748b'];
  const data = $derived(
    history(app.transactions, view, undefined, anchor).map((d) =>
      walletId === 'all' ? d : { ...d, ...walletTotals(app.transactions, walletId, d.range) }
    )
  );
  const current = $derived(data[data.length - 1]);
  const title = $derived(
    view === 'weekly'
      ? `${shortDate(current.range.start)} – ${formatDate(current.range.end)}`
      : view === 'yearly'
        ? String(anchor.getFullYear())
        : anchor.toLocaleString('en-US', { month: 'long', year: 'numeric' })
  );

  // Green is what is left of the money that came in; red means more went out than came in.
  const savings = $derived(
    current.saved >= 0
      ? [{ color: 'var(--good)', value: current.saved }, { color: '#818cf8', value: current.spent }]
      : [{ color: 'var(--bad)', value: 1 }]
  );

  const rows = $derived.by(() => {
    const byCat = {};
    for (const t of app.transactions) {
      if (t.type !== 'expense' || t.date < current.range.start || t.date > current.range.end) continue;
      if (walletId !== 'all' && !inWallet(t, walletId)) continue;
      byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    }
    return Object.entries(byCat)
      .map(([id, value]) => ({ ...cat(id), value, pct: current.spent ? value / current.spent : 0 }))
      .sort((a, b) => b.value - a.value);
  });

  const perWallet = $derived(
    allWallets().map((w, i) => ({ ...w, color: COLORS[i % COLORS.length], ...walletTotals(app.transactions, w.id, current.range) }))
  );
  const pies = $derived(
    [
      { title: 'Spending by wallet', none: 'No spending', key: 'spent' },
      { title: 'Savings by wallet', none: 'No wallet grew', key: 'saved' }
    ].map((p) => {
      const rows = perWallet.map((w) => ({ id: w.id, label: w.label, color: w.color, value: Math.max(0, w[p.key]) })).filter((r) => r.value > 0);
      return { ...p, rows, total: rows.reduce((s, r) => s + r.value, 0) };
    })
  );
</script>

<div class="topbar">
  <div>
    <h1>Analytics</h1>
    <div class="sub">What you spent and saved · <b>{title}</b></div>
  </div>
  <div class="flex wrap" style="gap:8px">
    <div class="seg">
      {#each Object.entries(VIEWS) as [id, p]}
        <button class={view === id ? 'on' : ''} onclick={() => (view = id)}>{p.label}</button>
      {/each}
    </div>
    <button
      class="btn btn-sm"
      type="button"
      onclick={() => (calendarOpen = !calendarOpen)}
      aria-label="Calendar"
      aria-expanded={calendarOpen}
      title="Pick a day"
    >
      <Icon name="calendar" size={16} />
    </button>
  </div>
</div>

{#if app.transactions.length === 0}
  <div class="card card-pad">
    <EmptyState title="Nothing to show yet" sub="Add money and expenses to see your charts." icon="chart">
      <button class="btn btn-primary" onclick={() => onAdd()}>Add an expense</button>
    </EmptyState>
  </div>
{:else}
  {#if calendarOpen}
    <div class="card card-pad" style="margin-bottom:16px">
      <Calendar {picked} transactions={app.transactions} onPick={pick} />
    </div>
  {/if}

  {#if picked}
    <div class="card card-pad" style="margin-bottom:16px">
      <div class="card-head">
        <div class="card-title">{new Date(picked).toLocaleDateString('en-US', { weekday: 'long' })}, {formatDate(picked)}</div>
        <button class="btn btn-sm btn-ghost" type="button" onclick={() => (picked = null)}>Close</button>
      </div>
      <div class="flex wrap" style="gap:28px;margin-bottom:8px">
        <div>
          <div class="muted" style="font-size:12.5px">Earned</div>
          <b class="mono" style="font-size:20px;color:var(--good)">{fmt(sumRange(app.transactions, dayRange, 'income'), code)}</b>
        </div>
        <div>
          <div class="muted" style="font-size:12.5px">Spent</div>
          <b class="mono" style="font-size:20px;color:var(--bad)">{fmt(sumRange(app.transactions, dayRange), code)}</b>
        </div>
      </div>
      <div style="margin-bottom:6px"><FlowFilter bind:value={flow} /></div>
      <TxList items={shownItems} {code} onEdit={onAdd} />
    </div>
  {/if}

  <WalletFilter bind:value={walletId} />

  <div class="card card-pad">
    <div class="card-head"><div class="card-title">Spent and saved</div><div class="card-sub">{picked ? `${data.length} ${noun}s up to the day you chose` : `last ${data.length} ${noun}s`}</div></div>
    <SavingsChart {data} {code} />
  </div>

  <div class="grid cols-2 mt">
  {#each pies as p (p.key)}
    <div class="card card-pad">
      <div class="card-head"><div class="card-title">{p.title}</div><div class="card-sub">{title}</div></div>
      {#if p.rows.length}
        <div class="flex wrap" style="gap:22px;justify-content:center">
          <Donut segments={p.rows} size={150} thickness={75} />
          <div class="legend" style="flex:1;min-width:190px">
            {#each p.rows as r (r.id)}
              <div class="legend-item" style="width:100%;{walletId === r.id ? 'font-weight:800' : ''}">
                <span class="dot" style="background:{r.color}"></span>
                <span style="flex:1">{r.label}</span>
                <b class="mono">{fmt(r.value, code)}</b>
                <span class="muted">{pct(r.value / p.total)}</span>
              </div>
            {/each}
          </div>
        </div>
      {:else}
        <div class="muted" style="font-size:13.5px">{p.none} in this {noun}.</div>
      {/if}
    </div>
  {/each}
  </div>

  <div class="grid cols-2 mt">
  <div class="card card-pad">
    <div class="card-head"><div class="card-title">Where your money went</div><div class="card-sub">{title}</div></div>
    {#if rows.length}
      <div class="flex wrap" style="gap:22px">
        <Donut segments={rows} centerTop={fmt(current.spent, code, { compact: true })} centerSub="spent" />
        <div class="legend" style="flex:1;min-width:190px">
          {#each rows as r}
            <div class="legend-item" style="width:100%">
              <span class="dot" style="background:{r.color}"></span>
              <span style="flex:1">{r.label}</span>
              <b class="mono">{fmt(r.value, code)}</b>
              <span class="muted">{pct(r.pct)}</span>
            </div>
          {/each}
        </div>
      </div>
    {:else}
      <div class="muted" style="font-size:13.5px">No spending in this {noun}.</div>
    {/if}
  </div>

  <div class="card card-pad">
    <div class="card-head"><div class="card-title">Your savings</div><div class="card-sub">{title}</div></div>
    {#if current.moneyIn > 0}
      <div class="flex wrap" style="gap:22px">
        <Donut segments={savings} centerTop={current.saved >= 0 ? pct(current.saved / current.moneyIn) : 'Over'} centerSub={current.saved >= 0 ? 'saved' : 'spent'} />
        <div class="legend" style="flex:1;min-width:190px">
          <div class="legend-item" style="width:100%">
            <span class="dot" style="background:{current.saved >= 0 ? 'var(--good)' : 'var(--bad)'}"></span>
            <span style="flex:1">{current.saved >= 0 ? 'Saved' : 'Overspent'}</span>
            <b class="mono">{fmt(Math.abs(current.saved), code)}</b>
          </div>
          <div class="legend-item" style="width:100%">
            <span class="dot" style="background:#818cf8"></span>
            <span style="flex:1">Spent</span>
            <b class="mono">{fmt(current.spent, code)}</b>
          </div>
          <div class="legend-item" style="width:100%">
            <span class="dot" style="background:var(--muted)"></span>
            <span style="flex:1">Money in</span>
            <b class="mono">{fmt(current.moneyIn, code)}</b>
          </div>
        </div>
      </div>
    {:else}
      <div class="muted" style="font-size:13.5px">No money added in this {noun}, so savings can't be worked out yet.</div>
    {/if}
  </div>
  </div>
{/if}
