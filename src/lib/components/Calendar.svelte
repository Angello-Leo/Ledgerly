<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { untrack } from 'svelte';

  // A small calendar drawn by the app, so it works the same on phones and computers.
  let { picked, transactions = [], onPick } = $props();

  // Open on the month of the chosen day.
  const start = new Date(untrack(() => picked) || Date.now());
  let shown = $state(new Date(start.getFullYear(), start.getMonth(), 1));

  const today = new Date().toDateString();
  const title = $derived(shown.toLocaleString('en-US', { month: 'long', year: 'numeric' }));
  const blanks = $derived((shown.getDay() + 6) % 7);
  const days = $derived(
    Array.from(
      { length: new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate() },
      (_, i) => new Date(shown.getFullYear(), shown.getMonth(), i + 1)
    )
  );
  // Which days have money in or out, for the little dots.
  const marks = $derived.by(() => {
    const out = {};
    for (const t of transactions) {
      if (t.type === 'transfer') continue;
      const key = new Date(t.date).toDateString();
      (out[key] ||= {})[t.type === 'income' ? 'in' : 'out'] = true;
    }
    return out;
  });

  function move(months) {
    shown = new Date(shown.getFullYear(), shown.getMonth() + months, 1);
  }
</script>

<div class="cal">
  <div class="cal-head">
    <button type="button" class="btn btn-sm" onclick={() => move(-12)} aria-label="Previous year">«</button>
    <button type="button" class="btn btn-sm" onclick={() => move(-1)} aria-label="Previous month">‹</button>
    <b>{title}</b>
    <button type="button" class="btn btn-sm" onclick={() => move(1)} aria-label="Next month">›</button>
    <button type="button" class="btn btn-sm" onclick={() => move(12)} aria-label="Next year">»</button>
  </div>
  <div class="cal-grid">
    {#each ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as d}
      <span class="cal-week">{d}</span>
    {/each}
    {#each Array(blanks) as _}
      <span></span>
    {/each}
    {#each days as day (day.getTime())}
      {@render cell(day)}
    {/each}
  </div>
  <div class="cal-key">
    <span><i style="background:var(--good)"></i> earned</span>
    <span><i style="background:var(--bad)"></i> spent</span>
  </div>
</div>

{#snippet cell(day)}
  <button
    type="button"
    class={['cal-day', { today: day.toDateString() === today, on: picked && day.toDateString() === new Date(picked).toDateString() }]}
    onclick={() => onPick(day.getTime())}
    aria-label={day.toDateString()}
  >
    {day.getDate()}
    <span class="cal-dots">
      {#if marks[day.toDateString()]?.in}<i style="background:var(--good)"></i>{/if}
      {#if marks[day.toDateString()]?.out}<i style="background:var(--bad)"></i>{/if}
    </span>
  </button>
{/snippet}

<style>
  .cal { max-width: 380px; margin: 0 auto; }
  .cal-head { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; }
  .cal-head b { flex: 1; text-align: center; font-size: 14.5px; }
  .cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  .cal-week { text-align: center; font-size: 11.5px; color: var(--muted); }
  .cal-day {
    height: 42px;
    padding: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    border: 1px solid transparent;
    border-radius: 9px;
    background: var(--surface-2);
    color: var(--text);
    font: inherit;
    font-size: 13.5px;
    cursor: pointer;
  }
  .cal-day.today { border-color: var(--border-strong); font-weight: 700; }
  .cal-day.on { border-color: var(--text); background: var(--surface-3); }
  .cal-dots { display: flex; gap: 3px; height: 5px; }
  i { display: inline-block; width: 5px; height: 5px; border-radius: 50%; }
  .cal-key { display: flex; gap: 14px; justify-content: center; margin-top: 10px; font-size: 12px; color: var(--muted); }
</style>
