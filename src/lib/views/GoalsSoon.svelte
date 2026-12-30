<script>
  import { launch, GOALS_OPEN } from '../launch.svelte.js';

  const left = $derived(Math.max(0, Math.ceil((GOALS_OPEN - launch.now) / 1000)));
  const parts = $derived([
    ['days', Math.floor(left / 86400)],
    ['hours', Math.floor(left / 3600) % 24],
    ['mins', Math.floor(left / 60) % 60],
    ['secs', left % 60]
  ]);
</script>

<div class="topbar">
  <div>
    <h1>Goals</h1>
    <div class="sub">Coming soon</div>
  </div>
</div>

<div class="card card-pad" style="text-align:center">
  <div style="font-size:56px" aria-hidden="true">🎁</div>
  <div class="card-title">Coming soon</div>
  <p class="muted" style="font-size:13.5px">Goals opens on January 1.</p>
  <div role="timer" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-width:360px;margin:0 auto">
    {#each parts as [label, value] (label)}
      <div class="projection" style="margin:0;padding:10px 2px">
        <b class="mono">{String(value).padStart(2, '0')}</b>
        <span class="muted">{label}</span>
      </div>
    {/each}
  </div>
</div>
