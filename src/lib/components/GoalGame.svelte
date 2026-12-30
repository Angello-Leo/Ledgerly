<script>
  import { untrack } from 'svelte';
  import { app, updateSettings } from '../store.svelte.js';
  import { LEVELS, badges } from '../goals.js';
  import { fmt } from '../format.js';

  let { progress, amount } = $props();
  const code = $derived(app.settings.currency || 'PHP');
  const level = $derived(LEVELS.findLastIndex((l) => progress.share >= l.at));
  const next = $derived(LEVELS[level + 1]);
  const list = $derived(badges(progress));
  let party = $state(false);

  // Celebrate each new level or badge once.
  $effect(() => {
    const score = level + list.filter((b) => b.got).length;
    untrack(() => {
      if (score <= (app.settings.goal.cheered || 0)) return;
      updateSettings({ goal: { ...app.settings.goal, cheered: score } });
      party = true;
    });
  });
  $effect(() => {
    if (!party) return;
    const timer = setTimeout(() => (party = false), 2500);
    return () => clearTimeout(timer);
  });
</script>

<div class="card card-pad mt game">
  {#if party}
    <div class="confetti" aria-hidden="true">
      {#each Array(24) as _, i}<span style="left:{(i * 37) % 100}%;animation-delay:{(i % 6) * 0.12}s">{['🎉', '✨', '🪙'][i % 3]}</span>{/each}
    </div>
  {/if}
  <div class="plant">{LEVELS[level].icon}</div>
  <b>Level {level + 1}: {LEVELS[level].name}</b>
  <div class="muted" style="font-size:12.5px">
    {next ? `Save ${fmt(Math.max(0, next.at * amount - progress.saved), code)} more to grow into a ${next.name} ${next.icon}` : 'Fully grown. Well done!'}
  </div>
  <div class="badges">
    {#each list as b (b.name)}
      <div class={['badge-tile', { got: b.got }]}>
        <span>{b.got ? b.icon : '🔒'}</span>
        <small>{b.name}</small>
      </div>
    {/each}
  </div>
</div>
