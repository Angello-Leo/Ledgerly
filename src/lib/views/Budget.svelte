<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { app, setBudget, setPeriod, removeCategory, updateSettings } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import WalletPicker from '../components/WalletPicker.svelte';
  import CategoryForm from '../components/CategoryForm.svelte';
  import { fmt, pct } from '../format.js';
  import { budgetProgress, totalBudget } from '../analytics.js';
  import { PERIODS, periodOf, periodRange } from '../period.js';
  import { shortDate } from '../date.js';

  let category = $state('');
  let amount = $state('');

  const code = $derived(app.settings.currency || 'PHP');
  const period = $derived(periodOf(app.settings));
  const range = $derived(periodRange(app.settings.budgetPeriod));
  const rows = $derived(budgetProgress(app.transactions, app.budgets, range));
  const limits = $derived(rows.filter((r) => r.budget > 0));
  const others = $derived(rows.filter((r) => !r.budget));
  const custom = $derived(rows.filter((r) => r.id.startsWith('c_')));
  // Only spending in categories that have a limit counts against the total.
  const total = $derived(totalBudget(app.budgets));
  const spent = $derived(limits.reduce((s, r) => s + r.spent, 0));
  const left = $derived(total - spent);

  function saveAllowance(e) {
    updateSettings({ monthlyIncome: Math.max(0, parseFloat(e.target.value) || 0) });
  }

  function add(e) {
    e.preventDefault();
    if (!category || !(parseFloat(amount) > 0)) return;
    setBudget(category, amount);
    category = '';
    amount = '';
  }
</script>

<div class="topbar">
  <div>
    <h1>Budget</h1>
    <div class="sub">Set the most you want to spend per {period.noun} ({shortDate(range.start)} – {shortDate(range.end)})</div>
  </div>
  <div class="seg">
    {#each Object.entries(PERIODS) as [id, p]}
      <button class={period === p ? 'on' : ''} onclick={() => setPeriod(id)}>{p.label}</button>
    {/each}
  </div>
</div>

<div class="card card-pad" style="margin-bottom:16px">
  <div class="field" style="margin-bottom:0">
    <label for="every">How often do you get your allowance?</label>
    <select id="every" class="select" value={app.settings.allowanceEvery} onchange={(e) => updateSettings({ allowanceEvery: e.target.value })}>
      {#each Object.entries(PERIODS) as [id, p]}<option value={id}>{p.label}</option>{/each}
    </select>
    <label for="allow" style="margin-top:8px">Amount</label>
    <input id="allow" class="input" type="number" min="0" step="0.01" placeholder="0.00" value={app.settings.monthlyIncome || ''} onchange={saveAllowance} />
    <span class="muted" style="font-size:12.5px">Added to your wallet after you confirm it each week or month.</span>
  </div>
  <div style="margin-top:14px"><WalletPicker bind:value={() => app.settings.allowanceWallet, (v) => updateSettings({ allowanceWallet: v })} label="Which wallet should it go to?" /></div>
</div>

<form class="card card-pad" onsubmit={add}>
  <div class="card-title" style="margin-bottom:12px">Add a limit</div>
  <div class="flex wrap" style="gap:8px">
    <select class="select" style="flex:2;min-width:160px" aria-label="Category" bind:value={category}>
      <option value="" disabled>Choose a category</option>
      {#each others as r}<option value={r.id}>{r.label}</option>{/each}
    </select>
    <input class="input" style="flex:1;min-width:110px" type="number" min="0" step="0.01" aria-label="Limit" placeholder="Amount" bind:value={amount} />
    <button class="btn btn-primary" type="submit">Set limit</button>
  </div>
</form>

<div class="card card-pad mt">
  {#if limits.length}
    <div class="card-title">
      {left < 0 ? `Over by ${fmt(-left, code)}` : `${fmt(left, code)} left`} of {fmt(total, code)}
    </div>
    <div class="hr"></div>
    {#each limits as r (r.id)}
      <div style="margin-bottom:18px">
        <div class="flex between wrap" style="gap:8px">
          <b style="font-size:14px">{r.label}</b>
          <div class="flex" style="gap:6px">
            <span class="muted" style="font-size:12.5px">{fmt(r.spent, code)} of</span>
            <input class="input" style="width:100px;padding:6px 8px" type="number" min="0" step="0.01" aria-label="{r.label} limit" value={r.budget} onchange={(e) => setBudget(r.id, e.target.value)} />
            <button class="tx-del" type="button" title="Remove limit" aria-label="Remove {r.label} limit" onclick={() => setBudget(r.id, 0)}>
              <Icon name="trash" size={14} />
            </button>
          </div>
        </div>
        <div class="bar mt-s">
          <span style="width:{pct(Math.min(1, r.pct))};background:{r.over ? 'var(--bad)' : r.pct > 0.8 ? 'var(--warn)' : r.color}"></span>
        </div>
      </div>
    {/each}
  {:else}
    <div class="muted" style="font-size:13.5px">No limits yet. Pick a category above, for example Food, and set an amount.</div>
  {/if}
</div>

<details class="card card-pad mt">
  <summary class="card-title" style="cursor:pointer">My own categories</summary>
  <div style="margin-top:12px">
    {#each custom as r (r.id)}
      <div class="flex between" style="margin-bottom:8px">
        <span class="flex" style="gap:8px"><span class="dot" style="background:{r.color}"></span>{r.label}</span>
        <button class="tx-del" aria-label="Delete {r.label}" onclick={() => confirm(`Delete the ${r.label} category?`) && removeCategory(r.id)}>
          <Icon name="trash" size={14} />
        </button>
      </div>
    {/each}
    <CategoryForm />
  </div>
</details>
