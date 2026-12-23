<script>
  import { app, setBudget, updateSettings, setPeriod, removeCategory } from '../store.svelte.js';
  import CategoryForm from '../components/CategoryForm.svelte';
  import { PERIODS, periodOf, periodRange, sumRange } from '../period.js';
  import Icon from '../components/Icon.svelte';
  import { fmt, pct } from '../format.js';
  import { budgetProgress, totalBudget } from '../analytics.js';
  import { categoryForecasts } from '../ml.js';
  import { shortDate } from '../date.js';

  let period = $derived(periodOf(app.settings));
  let range = $derived(periodRange(app.settings.budgetPeriod));
  let label = $derived(`${shortDate(range.start)} – ${shortDate(range.end)}`);
  let code = $derived(app.settings.currency || 'PHP');
  let rows = $derived(budgetProgress(app.transactions, app.budgets, range));
  let total = $derived(totalBudget(app.budgets));
  let spent = $derived(sumRange(app.transactions, range));
  let left = $derived(Math.max(0, total - spent));
  let usedPct = $derived(total > 0 ? Math.min(1, spent / total) : 0);
  let suggestions = $derived(categoryForecasts(app.transactions, 12));

  function suggest() {
    for (const s of suggestions) {
      if (s.predicted > 0) setBudget(s.id, Math.round(s.predicted / period.perMonth));
    }
  }
  function setIncome(e) {
    updateSettings({ monthlyIncome: Math.max(0, parseFloat(e.target.value) || 0) });
  }
</script>

<div class="topbar">
  <div>
    <h1>Budget</h1>
    <div class="sub">{label} · set limits, stay accountable</div>
  </div>
  <div class="flex" style="gap:10px;flex-wrap:wrap">
    <div class="seg">
      {#each Object.entries(PERIODS) as [id, p]}
        <button class={period === p ? 'on' : ''} onclick={() => setPeriod(id)}>{p.label}</button>
      {/each}
    </div>
    <button class="btn" onclick={suggest}>
      <Icon name="sparkles" size={16} /> Suggest from history
    </button>
  </div>
</div>

<div class="card card-pad" style="margin-bottom:16px">
  <div class="grid cols-3">
    <div>
      <div class="muted" style="font-size:12.5px;font-weight:600">Total budget</div>
      <div style="font-size:24px;font-weight:700;letter-spacing:-0.02em">{fmt(total, code)}</div>
    </div>
    <div>
      <div class="muted" style="font-size:12.5px;font-weight:600">Spent</div>
      <div style="font-size:24px;font-weight:700;letter-spacing:-0.02em">{fmt(spent, code)}</div>
    </div>
    <div>
      <div class="muted" style="font-size:12.5px;font-weight:600">Left this {period.noun}</div>
      <div style="font-size:24px;font-weight:700;letter-spacing:-0.02em;color:{left > 0 ? 'var(--good)' : 'var(--bad)'}">
        {fmt(left, code)}
      </div>
    </div>
  </div>
  <div class="bar mt"><span style="width:{pct(usedPct)};background:{usedPct > 1 ? 'var(--bad)' : 'var(--brand)'}"></span></div>
</div>

<div class="card card-pad">
  <div class="card-head">
    <div class="card-title">{period.label} allowance</div>
  </div>
  <div class="field" style="max-width:280px;margin-bottom:0">
    <label for="inc">How much you get every {period.noun}</label>
    <input id="inc" class="input" type="number" min="0" step="0.01" value={app.settings.monthlyIncome || ''} oninput={setIncome} placeholder="0.00" />
  </div>

  <div class="hr"></div>
  <div class="card-title" style="margin-bottom:12px">Per-category limits</div>

  <div class="grid cols-2">
    {#each rows as r}
      <div class="card-pad" style="border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface-2)">
        <div class="flex between">
          <div class="flex" style="gap:8px">
            <span class="dot" style="background:{r.color};width:11px;height:11px"></span>
            <b style="font-size:13.5px">{r.label}</b>
            {#if r.id.startsWith('c_')}
              <button class="tx-del" title="Delete category" aria-label="Delete category" onclick={() => confirm(`Delete the ${r.label} category?`) && removeCategory(r.id)}>
                <Icon name="trash" size={14} />
              </button>
            {/if}
          </div>
          <span class="muted" style="font-size:12px">
            {fmt(r.spent, code)} / {fmt(r.budget, code) || '—'}
          </span>
        </div>
        <div class="bar mt-s">
          <span
            style="width:{pct(Math.min(1, r.pct))};background:{r.over ? 'var(--bad)' : r.pct > 0.8 ? 'var(--warn)' : r.color}"
          ></span>
        </div>
        <div class="flex" style="gap:8px;margin-top:10px">
          <input
            class="input"
            type="number"
            min="0"
            step="0.01"
            placeholder="Set limit"
            value={app.budgets[r.id] || ''}
            oninput={(e) => setBudget(r.id, e.target.value)}
            style="padding:8px 10px;font-size:13px"
          />
          {#if r.over}
            <span class="pill" style="background:var(--bad-soft);color:var(--bad)">{pct(r.pct)} over</span>
          {/if}
        </div>
      </div>
    {/each}
  </div>

  <div class="hr"></div>
  <div class="card-title" style="margin-bottom:10px">Add your own category</div>
  <CategoryForm />
</div>
