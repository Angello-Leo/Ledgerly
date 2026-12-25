<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { fmt } from '../format.js';

  let { data, code = 'PHP' } = $props();
  const max = $derived(Math.max(1, ...data.flatMap((d) => [d.spent, Math.abs(d.saved)])));
  const height = (v) => (v > 0 ? Math.max(2, (v / max) * 100) : 0);
  const money = (v) => fmt(v, code, { compact: true });
</script>

<div class="legend" style="margin-bottom:12px">
  <span class="legend-item"><span class="dot" style="background:var(--brand)"></span>Spent</span>
  <span class="legend-item"><span class="dot" style="background:var(--good)"></span>Saved</span>
  <span class="legend-item"><span class="dot" style="background:var(--bad)"></span>Overspent</span>
</div>

<div style="display:flex;gap:8px">
  {#each data as d}
    <div style="flex:1;min-width:0;text-align:center">
      <div style="height:190px;display:flex;align-items:flex-end;justify-content:center;gap:4px">
        {#each [{ name: 'Spent', v: d.spent, color: 'var(--brand)' }, { name: d.saved < 0 ? 'Overspent' : 'Saved', v: Math.abs(d.saved), color: d.saved < 0 ? 'var(--bad)' : 'var(--good)' }] as bar}
          <div style="flex:1;max-width:28px;height:100%;display:flex;flex-direction:column;justify-content:flex-end" title="{bar.name}: {fmt(bar.v, code)}">
            <span class="muted" style="font-size:10px;white-space:nowrap">{bar.v > 0 ? money(bar.v) : ''}</span>
            <div style="height:{height(bar.v) * 0.9}%;background:{bar.color};border-radius:5px 5px 0 0" role="img" aria-label="{d.label} {bar.name} {fmt(bar.v, code)}"></div>
          </div>
        {/each}
      </div>
      <div class="muted" style="font-size:11.5px;border-top:1px solid var(--border);padding-top:4px">{d.label}</div>
    </div>
  {/each}
</div>
