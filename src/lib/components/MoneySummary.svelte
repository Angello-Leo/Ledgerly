<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { untrack } from 'svelte';
  import { app } from '../store.svelte.js';
  import { fmt, pct } from '../format.js';
  import { VIEWS } from '../period.js';
  import { history } from '../history.js';
  import { cat } from '../categories.js';
  import { totalBudget, budgetProgress } from '../analytics.js';

  let view = $state(untrack(() => app.settings.budgetPeriod || 'monthly'));

  const code = $derived(app.settings.currency || 'PHP');
  const noun = $derived(VIEWS[view].noun);
  const data = $derived(history(app.transactions, view, 2));
  const before = $derived(data[0]);
  const now = $derived(data[1]);
  const expenses = $derived(app.transactions.filter((t) => t.type === 'expense' && t.date >= now.range.start && t.date <= now.range.end));
  const top = $derived.by(() => {
    const byCat = {};
    for (const t of expenses) byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    return Object.entries(byCat)
      .map(([id, value]) => ({ label: cat(id).label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 3);
  });

  const tips = $derived.by(() => {
    const out = [];
    if (now.spent === 0) return [`Record your expenses to get tips for this ${noun}.`];
    if (now.moneyIn > 0 && now.saved < 0) out.push(`You spent ${fmt(-now.saved, code)} more than you received. Hold off on non-essentials for now.`);
    else if (now.moneyIn > 0 && now.saved / now.moneyIn < 0.2) out.push(`Try to keep at least 20% of your money. That is ${fmt(now.moneyIn * 0.2, code)} this ${noun}.`);
    if (top[0] && top[0].value / now.spent > 0.4) out.push(`${top[0].label} is ${pct(top[0].value / now.spent)} of your spending. Cutting it by a tenth would save ${fmt(top[0].value * 0.1, code)}.`);
    if (before.spent > 0 && now.spent > before.spent * 1.15) out.push(`You have already spent more than last ${noun}. Check what changed.`);
    if (!totalBudget(app.budgets)) out.push('Set a budget limit on the Budget page so you know when to stop.');
    else if (view === app.settings.budgetPeriod) {
      for (const r of budgetProgress(app.transactions, app.budgets, now.range).filter((r) => r.over).slice(0, 2))
        out.push(`${r.label} is over its limit by ${fmt(r.spent - r.budget, code)}.`);
    }
    return out.length ? out : ['Nice work, your spending looks under control. Keep it up.'];
  });
</script>

<div class="card card-pad" style="margin-bottom:16px">
  <div class="flex between wrap">
    <div class="card-title">Your {noun} so far</div>
    <div class="seg">
      {#each Object.entries(VIEWS) as [id, p]}
        <button class={view === id ? 'on' : ''} onclick={() => (view = id)}>{p.label}</button>
      {/each}
    </div>
  </div>

  <p style="margin:14px 0 6px">
    You spent <b>{fmt(now.spent, code)}</b>.
    {#if now.moneyIn === 0}
      No money in is recorded this {noun}, so savings cannot be worked out.
    {:else if now.saved >= 0}
      You saved <b style="color:var(--good)">{fmt(now.saved, code)}</b> of the {fmt(now.moneyIn, code)} you received.
    {:else}
      You overspent by <b style="color:var(--bad)">{fmt(-now.saved, code)}</b>.
    {/if}
  </p>
  {#if top.length}
    <p class="muted" style="margin:0;font-size:13.5px">
      Most of it went to {top.map((c) => `${c.label} (${fmt(c.value, code)})`).join(', ')}.
    </p>
  {/if}
  {#if before.spent > 0}
    <p class="muted" style="margin:4px 0 0;font-size:13.5px">Last {noun} you spent {fmt(before.spent, code)}.</p>
  {/if}

  <div class="hr"></div>
  <div class="card-title" style="margin-bottom:6px">What you can improve</div>
  <ul style="margin:0;padding-left:18px">
    {#each tips as tip}<li style="margin-bottom:4px;font-size:13.5px">{tip}</li>{/each}
  </ul>
</div>
