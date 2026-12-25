<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { app } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import BarChart from '../components/BarChart.svelte';
  import MoneySummary from '../components/MoneySummary.svelte';
  import InsightsList from '../components/Insights.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { fmt, pct } from '../format.js';
  import { monthlyExpenseTotals } from '../analytics.js';
  import { analyze } from '../ml.js';
  import { shortMonth, formatDate, todayKey, monthLabel } from '../date.js';
  import { cat } from '../categories.js';

  let { onAdd } = $props();

  const code = $derived(app.settings.currency || 'PHP');
  const result = $derived(analyze(app.transactions, app.budgets, app.settings));
  const forecast = $derived(result.forecast);
  const chartData = $derived(
    monthlyExpenseTotals(app.transactions, 12)
      .map((m) => ({ label: shortMonth(m.key), value: m.total }))
      .concat([{ label: 'Next', value: forecast.predicted, color: 'var(--brand-2)' }])
  );
  const maxCat = $derived(Math.max(1, ...result.categories.map((c) => c.predicted)));
  const anomalies = $derived(result.anomalies);
  const recurring = $derived(result.recurring);
</script>

<div class="topbar">
  <div>
    <h1>Insights</h1>
    <div class="sub">How you spend, what you save and what to improve</div>
  </div>
</div>

{#if app.transactions.length === 0}
  <div class="card card-pad">
    <EmptyState title="No data to learn from yet" sub="Add a few months of expenses for forecasts and tips." icon="sparkles">
      <button class="btn btn-primary" onclick={() => onAdd()}>Add an expense</button>
    </EmptyState>
  </div>
{:else}
  <MoneySummary />

  <details>
  <summary class="card card-pad card-title" style="cursor:pointer;margin-bottom:16px">Forecasts, recurring charges and unusual spending</summary>
  <div class="grid cols-3">
    <div class="card card-pad stat span-2">
      <div class="flex between wrap" style="gap:12px">
        <div>
          <div class="label">Projected spend · {monthLabel(forecast.nextKey)}</div>
          <div class="value">{fmt(forecast.predicted, code)}</div>
          <div class="delta {forecast.trendPct >= 0 ? 'up' : 'down'}">
            {forecast.trendPct >= 0 ? '▲' : '▼'} {pct(Math.abs(forecast.trendPct))} monthly trend
          </div>
        </div>
        <div style="text-align:right">
          <span class="pill" style="background:{forecast.confidence > 0.5 ? 'var(--good-soft)' : 'var(--warn-soft)'};color:{forecast.confidence > 0.5 ? 'var(--good)' : 'var(--warn)'}">
            {Math.round(forecast.confidence * 100)}% confidence
          </span>
          <div class="muted" style="font-size:12.5px;margin-top:8px">
            range {fmt(forecast.lower, code, { compact: true })}–{fmt(forecast.upper, code, { compact: true })}
          </div>
          <div class="muted" style="font-size:12px">model: {forecast.method}</div>
        </div>
      </div>
      <div class="mt"><BarChart data={chartData} format={(v) => fmt(v, code, { compact: true })} height={200} /></div>
    </div>

    <div class="card card-pad">
      <div class="card-title">Suggestions</div>
      <div class="mt-s"><InsightsList insights={result.insights} /></div>
    </div>
  </div>

  <div class="grid cols-2 mt">
    <div class="card card-pad">
      <div class="card-head"><div class="card-title">Where you'll spend next month</div><div class="card-sub">top categories</div></div>
      {#each result.categories as c}
        <div class="tx" style="padding:11px 2px">
          <div class="tx-icon" style="background:{c.color}22;color:{c.color}">{c.label.charAt(0)}</div>
          <div class="tx-main">
            <div class="tx-title">{c.label}</div>
            <div class="bar mt-s"><span style="width:{pct(c.predicted / maxCat)};background:{c.color}"></span></div>
          </div>
          <div style="text-align:right;white-space:nowrap">
            <div class="tx-amt">{fmt(c.predicted, code)}</div>
            <div class="muted" style="font-size:11.5px">{c.trendPct > 0.08 ? '▲ rising' : c.trendPct < -0.08 ? '▼ easing' : 'steady'}</div>
          </div>
        </div>
      {:else}
        <div class="muted" style="font-size:13.5px">Not enough history per category yet.</div>
      {/each}
    </div>

    <div class="grid" style="gap:16px;align-content:start">
      <div class="card card-pad">
        <div class="card-head"><div class="card-title">Recurring charges</div><div class="card-sub">likely monthly</div></div>
        {#each recurring as r}
          <div class="tx" style="padding:10px 2px">
            <div class="tx-icon" style="background:var(--brand-soft);color:var(--brand-strong)"><Icon name="calendar" size={15} /></div>
            <div class="tx-main">
              <div class="tx-title">{r.note || cat(r.category).label}</div>
              <div class="tx-meta">next ~{formatDate(r.nextDate)}</div>
            </div>
            <div class="tx-amt">{fmt(r.amount, code)}</div>
          </div>
        {:else}
          <div class="muted" style="font-size:13.5px">No recurring pattern detected.</div>
        {/each}
      </div>

      <div class="card card-pad">
        <div class="card-head"><div class="card-title">Unusual activity</div><div class="card-sub">statistical outliers</div></div>
        {#each anomalies as a}
          <div class="tx" style="padding:10px 2px">
            <div class="tx-icon" style="background:var(--warn-soft);color:var(--warn)"><Icon name="alert" size={15} /></div>
            <div class="tx-main">
              <div class="tx-title">{a.reason}</div>
              {#if a.tx}<div class="tx-meta">{a.tx.note || cat(a.tx.category).label} · {formatDate(a.tx.date)}</div>{/if}
            </div>
          </div>
        {:else}
          <div class="muted" style="font-size:13.5px">Nothing unusual — your spending looks normal.</div>
        {/each}
      </div>
    </div>
  </div>
  </details>
{/if}
