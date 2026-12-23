<script>
  import { app } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import Donut from '../components/Donut.svelte';
  import BarChart from '../components/BarChart.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { fmt, pct } from '../format.js';
  import {
    categoryBreakdown,
    dailySeries,
    weekdayAvg,
    topMerchants,
    sumExpenses,
    sumIncome
  } from '../analytics.js';
  import { todayKey, monthLabel, daysInMonth } from '../date.js';

  let { onAdd } = $props();

  const key = $derived(todayKey());
  const code = $derived(app.settings.currency || 'PHP');
  const breakdown = $derived(categoryBreakdown(app.transactions, key));
  const daily = $derived(
    dailySeries(app.transactions, key).map((v, i) => ({ label: String(i + 1), value: v }))
  );
  const week = $derived(weekdayAvg(app.transactions).map((d) => ({ label: d.day, value: d.avg })));
  const merchants = $derived(topMerchants(app.transactions, key, 6));
  const spent = $derived(sumExpenses(app.transactions, key));
  const income = $derived(sumIncome(app.transactions, key));
  const hasData = $derived(app.transactions.length > 0);
</script>

<div class="topbar">
  <div>
    <h1>Analytics</h1>
    <div class="sub">{monthLabel(key)} · what your money is doing</div>
  </div>
</div>

{#if !hasData}
  <div class="card card-pad">
    <EmptyState title="Nothing to analyze yet" sub="Add expenses to unlock charts and patterns." icon="chart">
      <button class="btn btn-primary" onclick={() => onAdd()}>Add an expense</button>
    </EmptyState>
  </div>
{:else}
  <div class="grid cols-3">
    <div class="card card-pad stat">
      <div class="label">Spent</div>
      <div class="value">{fmt(spent, code)}</div>
    </div>
    <div class="card card-pad stat">
      <div class="label">Allowance</div>
      <div class="value">{fmt(income, code)}</div>
    </div>
    <div class="card card-pad stat">
      <div class="label">Net</div>
      <div class="value" style={income - spent >= 0 ? 'color:var(--good)' : 'color:var(--bad)'}>
        {fmt(income - spent, code)}
      </div>
    </div>
  </div>

  <div class="grid cols-2 mt">
    <div class="card card-pad">
      <div class="card-head"><div class="card-title">Category breakdown</div><div class="card-sub">{monthLabel(key)}</div></div>
      <div class="flex" style="gap:22px;align-items:center;flex-wrap:wrap">
        <Donut segments={breakdown.rows} centerTop={fmt(breakdown.total, code, { compact: true })} centerSub="total" />
        <div class="legend" style="flex:1;min-width:190px">
          {#each breakdown.rows as r}
            <div class="legend-item">
              <span class="dot" style="background:{r.color}"></span>
              <span style="flex:1">{r.label}</span>
              <b class="mono">{fmt(r.value, code, { compact: true })}</b>
              <span class="muted">{pct(r.pct)}</span>
            </div>
          {/each}
        </div>
      </div>
    </div>

    <div class="card card-pad">
      <div class="card-head"><div class="card-title">Daily spending</div><div class="card-sub">day of month</div></div>
      <BarChart data={daily} format={(v) => fmt(v, code, { compact: true })} height={210} />
    </div>
  </div>

  <div class="grid cols-2 mt">
    <div class="card card-pad">
      <div class="card-head"><div class="card-title">Weekday patterns</div><div class="card-sub">avg spend by day</div></div>
      <BarChart data={week} format={(v) => fmt(v, code, { compact: true })} height={200} />
    </div>

    <div class="card card-pad">
      <div class="card-head"><div class="card-title">Top merchants</div><div class="card-sub">by amount this month</div></div>
      {#each merchants as m}
        <div class="tx" style="padding:10px 2px">
          <div class="tx-main">
            <div class="tx-title">{m.name}</div>
            <div class="bar mt-s"><span style="width:{pct(m.value / merchants[0].value)};background:var(--brand)"></span></div>
          </div>
          <div class="tx-amt">{fmt(m.value, code)}</div>
        </div>
      {:else}
        <div class="muted" style="padding:10px 2px;font-size:13.5px">No merchant data yet.</div>
      {/each}
    </div>
  </div>
{/if}
