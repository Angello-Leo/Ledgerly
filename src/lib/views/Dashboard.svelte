<script>
  import { app, setPeriod } from '../store.svelte.js';
  import { cat } from '../categories.js';
  import Icon from '../components/Icon.svelte';
  import Donut from '../components/Donut.svelte';
  import BarChart from '../components/BarChart.svelte';
  import TxList from '../components/TxList.svelte';
  import Insights from '../components/Insights.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { fmt, pct } from '../format.js';
  import { PERIODS, periodOf, periodRange, sumRange } from '../period.js';
  import {
    monthlyExpenseTotals,
    budgetProgress,
    totalBudget
  } from '../analytics.js';
  import { forecastNextMonth, generateInsights } from '../ml.js';
  import { todayKey, monthLabel, shortMonth, shortDate } from '../date.js';

  let { onAdd } = $props();

  const key = $derived(todayKey());
  const code = $derived(app.settings.currency || 'PHP');
  const period = $derived(periodOf(app.settings));
  const range = $derived(periodRange(app.settings.budgetPeriod));
  const spent = $derived(sumRange(app.transactions, range));
  const income = $derived(app.settings.monthlyIncome || sumRange(app.transactions, range, 'income'));
  const budget = $derived(totalBudget(app.budgets));
  const rangeLabel = $derived(
    app.settings.budgetPeriod === 'weekly' ? `${shortDate(range.start)} – ${shortDate(range.end)}` : monthLabel(key)
  );
  // Spending per category for the week or month being shown.
  const breakdown = $derived.by(() => {
    const byCat = {};
    for (const t of app.transactions) {
      if (t.type === 'income' || t.date < range.start || t.date > range.end) continue;
      byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    }
    const rows = Object.entries(byCat)
      .map(([id, value]) => ({ ...cat(id), value, pct: spent ? value / spent : 0 }))
      .sort((a, b) => b.value - a.value);
    return { total: spent, rows };
  });
  const budgetLeft = $derived(budget > 0 ? Math.max(0, budget - spent) : Math.max(0, income - spent));
  const recent = $derived([...app.transactions].sort((a, b) => b.date - a.date).slice(0, 6));
  const forecast = $derived(forecastNextMonth(app.transactions));
  const months = $derived(
    monthlyExpenseTotals(app.transactions, 6).map((m) => ({ label: shortMonth(m.key), value: m.total }))
  );
  const chartData = $derived([...months, { label: 'Next', value: forecast.predicted, color: 'var(--brand-2)' }]);
  const insights = $derived(generateInsights(app.transactions, forecast, app.budgets, app.settings).slice(0, 4));
  const hasData = $derived(app.transactions.length > 0);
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

{#if !hasData}
  <div class="card card-pad">
    <EmptyState title="No transactions yet" sub="Add an expense to start tracking." icon="wallet">
      <button class="btn btn-primary" onclick={() => onAdd()}>Add your first</button>
    </EmptyState>
  </div>
{:else}
  <div class="grid cols-4">
    <div class="card card-pad stat">
      <div class="label">Spent this {period.noun}</div>
      <div class="value">{fmt(spent, code)}</div>
      <div class="delta flat">of {fmt(income, code)} allowance</div>
    </div>
    <div class="card card-pad stat">
      <div class="label">Budget left</div>
      <div class="value">{fmt(budgetLeft, code)}</div>
      <div class="delta {budget > 0 && spent > budget ? 'up' : 'down'}">
        {budget > 0 ? pct(Math.min(1, spent / budget)) + ' used' : pct(income ? spent / income : 0) + ' of allowance'}
      </div>
    </div>
    <div class="card card-pad stat">
      <div class="label">Projected next month</div>
      <div class="value">{fmt(forecast.predicted, code)}</div>
      <div class="delta {forecast.trendPct >= 0 ? 'up' : 'down'}">
        {forecast.trendPct >= 0 ? '▲' : '▼'} {pct(Math.abs(forecast.trendPct))} trend
      </div>
    </div>
    <div class="card card-pad stat">
      <div class="label">Total budget</div>
      <div class="value">{fmt(budget, code)}</div>
      <div class="delta flat">{Object.keys(app.budgets).filter((k) => app.budgets[k] > 0).length} categories</div>
    </div>
  </div>

  <div class="grid cols-2 mt">
    <div class="card card-pad">
      <div class="card-head">
        <div>
          <div class="card-title">Where it goes</div>
          <div class="card-sub">{rangeLabel} by category</div>
        </div>
      </div>
      <div class="flex" style="gap:22px;align-items:center;flex-wrap:wrap">
        <Donut
          segments={breakdown.rows}
          centerTop={fmt(breakdown.total, code, { compact: true })}
          centerSub="spent"
        />
        <div class="legend" style="flex:1;min-width:180px">
          {#each breakdown.rows.slice(0, 6) as r}
            <div class="legend-item">
              <span class="dot" style="background:{r.color}"></span>
              {r.label} · {pct(r.pct)}
            </div>
          {/each}
        </div>
      </div>
    </div>

    <div class="card card-pad">
      <div class="card-head">
        <div>
          <div class="card-title">Spending trend</div>
          <div class="card-sub">Last 6 months + projection</div>
        </div>
        <span class="pill" style="background:var(--brand-soft);color:var(--brand-strong)">{forecast.method}</span>
      </div>
      <BarChart data={chartData} format={(v) => fmt(v, code, { compact: true })} />
      <div class="muted" style="font-size:12.5px;margin-top:6px">
        Confidence: {Math.round((forecast.confidence || 0) * 100)}% · range {fmt(forecast.lower, code, { compact: true })}–{fmt(forecast.upper, code, { compact: true })}
      </div>
    </div>
  </div>

  <div class="grid cols-2 mt">
    <div class="card card-pad">
      <div class="card-head">
        <div class="card-title">Recent transactions</div>
        <a class="card-sub" style="color:var(--brand-strong)" href="#/expenses" onclick={(e) => { e.preventDefault(); location.hash = '#/expenses'; }}>View all</a>
      </div>
      <TxList items={recent} {code} onEdit={onAdd} />
    </div>

    <div class="card card-pad">
      <div class="card-head">
        <div class="card-title">Suggestions for you</div>
        <a class="card-sub" style="color:var(--brand-strong)" href="#/insights" onclick={(e) => { e.preventDefault(); location.hash = '#/insights'; }}>See all</a>
      </div>
      <Insights insights={insights} />
    </div>
  </div>
{/if}
