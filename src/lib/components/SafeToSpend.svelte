<script>
  import { app } from '../store.svelte.js';
  import { totalBudget, isBudgeted } from '../analytics.js';
  import { periodOf, periodRange, sumRange } from '../period.js';
  import { allWallets, balanceOf } from '../wallets.js';
  import { fmt, pct } from '../format.js';

  let { showEdit = true } = $props();

  const code = $derived(app.settings.currency || 'PHP');
  const period = $derived(periodOf(app.settings));
  const budget = $derived(totalBudget(app.budgets));

  // What is left of the budget, shared equally over the days left (today included).
  const info = $derived.by(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const range = periodRange(app.settings.budgetPeriod, now);
    const counted = app.transactions.filter((t) => isBudgeted(app.budgets, t.category));
    const before = sumRange(counted, { start: range.start, end: today - 1 });
    const spentToday = sumRange(counted, { start: today, end: today + 86_399_999 });
    const daysLeft = Math.max(1, Math.round((range.end - today) / 86_400_000));
    const daily = Math.max(0, (budget - before) / daysLeft);
    const money = allWallets().reduce((s, w) => s + balanceOf(w.id), 0);
    // Never suggest more than you actually have.
    const safe = Math.floor(Math.max(0, Math.min(daily - spentToday, money)));
    const used = before + spentToday;
    // Spending in categories without a limit is not part of the budget.
    const outside = sumRange(app.transactions.filter((t) => !(isBudgeted(app.budgets, t.category))), range);
    const share = budget > 0 ? used / budget : 0;
    const color = share > 1 ? 'var(--bad)' : share >= 0.8 ? 'var(--warn)' : 'var(--good)';
    return { safe, spentToday, daysLeft, left: budget - used, share, color, outside };
  });
</script>

<div class="card card-pad" style="text-align:center;margin-bottom:14px">
  <div class="muted" style="font-size:12.5px">Safe to spend today</div>
  {#if budget > 0}
    <div class="mono" style="font-size:36px;font-weight:800;color:{info.safe > 0 ? 'var(--good)' : 'var(--bad)'}">{fmt(info.safe, code)}</div>
    <div class="muted" style="font-size:12.5px">
      Spent today {fmt(info.spentToday, code)} · {info.daysLeft} day{info.daysLeft === 1 ? '' : 's'} left this {period.noun}
    </div>
    <div class="bar mt-s" role="progressbar" aria-label="Budget used" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.min(100, Math.round(info.share * 100))}>
      <span style="width:{pct(Math.min(1, info.share))};background:{info.color}"></span>
    </div>
    <div class="mt-s" style="font-size:13px;font-weight:650">
      {info.left < 0 ? `Over by ${fmt(-info.left, code)}` : `${fmt(info.left, code)} left`} of {fmt(budget, code)} this {period.noun}
    </div>
    {#if info.outside > 0}
      <div class="muted" style="font-size:12px">{fmt(info.outside, code)} spent outside your budget</div>
    {/if}
    {#if showEdit}<a class="btn btn-sm" style="margin-top:10px" href="#/budget">Edit budget</a>{/if}
  {:else}
    <p class="muted" style="font-size:13.5px">Set a budget to see how much you can spend each day.</p>
    {#if showEdit}<a class="btn btn-sm" href="#/budget">Set a budget</a>{/if}
  {/if}
</div>
