<script>
  import { untrack } from 'svelte';
  import { app } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import Donut from '../components/Donut.svelte';
  import SavingsChart from '../components/SavingsChart.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { fmt, pct } from '../format.js';
  import { shortDate, formatDate } from '../date.js';
  import { VIEWS } from '../period.js';
  import { history } from '../history.js';
  import { cat } from '../categories.js';

  let { onAdd } = $props();

  // Only changes what you see here, not your budget plan.
  let view = $state(untrack(() => app.settings.budgetPeriod || 'monthly'));

  const code = $derived(app.settings.currency || 'PHP');
  const noun = $derived(VIEWS[view].noun);
  // Any day inside the week, month or year you want to look at.
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let picked = $state(iso(new Date()));
  let picker = $state();
  const anchor = $derived(new Date(`${picked}T12:00:00`));
  const data = $derived(history(app.transactions, view, undefined, anchor));
  const current = $derived(data[data.length - 1]);
  const title = $derived(
    view === 'weekly'
      ? `${shortDate(current.range.start)} – ${formatDate(current.range.end)}`
      : view === 'yearly'
        ? String(anchor.getFullYear())
        : anchor.toLocaleString('en-US', { month: 'long', year: 'numeric' })
  );
  const isNow = $derived(Date.now() >= current?.range.start && Date.now() <= current?.range.end);

  function openCalendar() {
    try {
      picker.showPicker();
    } catch {
      picker.focus();
      picker.click();
    }
  }

  const rows = $derived.by(() => {
    const byCat = {};
    for (const t of app.transactions) {
      if (t.type !== 'expense' || t.date < current.range.start || t.date > current.range.end) continue;
      byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    }
    return Object.entries(byCat)
      .map(([id, value]) => ({ ...cat(id), value, pct: current.spent ? value / current.spent : 0 }))
      .sort((a, b) => b.value - a.value);
  });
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
    <div style="position:relative">
      <button class="btn btn-sm" type="button" onclick={openCalendar} aria-label="Choose a {noun}" title="Choose a {noun}">
        <Icon name="calendar" size={16} />
      </button>
      <input
        bind:this={picker}
        type="date"
        tabindex="-1"
        aria-label="Pick a date"
        value={picked}
        onchange={(e) => (picked = e.target.value || iso(new Date()))}
        style="position:absolute;right:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none"
      />
    </div>
    {#if !isNow}
      <button class="btn btn-sm btn-ghost" type="button" onclick={() => (picked = iso(new Date()))}>This {noun}</button>
    {/if}
  </div>
</div>

{#if app.transactions.length === 0}
  <div class="card card-pad">
    <EmptyState title="Nothing to show yet" sub="Add money and expenses to see your charts." icon="chart">
      <button class="btn btn-primary" onclick={() => onAdd()}>Add an expense</button>
    </EmptyState>
  </div>
{:else}
  <div class="card card-pad">
    <div class="card-head"><div class="card-title">Spent and saved</div><div class="card-sub">{data.length} {noun}s up to your choice</div></div>
    <SavingsChart {data} {code} />
  </div>

  <div class="card card-pad mt">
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
{/if}
