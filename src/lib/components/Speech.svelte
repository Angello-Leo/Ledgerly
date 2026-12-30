<script>
  import '../avatarFont.css';

  let { lines = [], mood = 'idle' } = $props();

  const total = $derived(lines.reduce((s, l) => s + l.length, 0));
  let shown = $state(0);

  // Types the words out, a few letters at a time.
  $effect(() => {
    const end = total;
    shown = matchMedia('(prefers-reduced-motion: reduce)').matches ? end : 0;
    const timer = setInterval(() => {
      if (shown < end) shown += 1;
      else clearInterval(timer);
    }, 28);
    return () => clearInterval(timer);
  });

  // Split each line into typed and not-yet-typed text, with money picked out.
  const typed = $derived.by(() => {
    let left = shown;
    return lines.map((line) => {
      const parts = line.split(/((?:S)?\p{Sc}\s?\d[\d,]*(?:\.\d+)?)/u).map((text, i) => {
        const n = Math.max(0, Math.min(text.length, left));
        left -= n;
        return { money: i % 2 === 1, on: text.slice(0, n), off: text.slice(n) };
      });
      return parts;
    });
  });
</script>

<button type="button" class={['speech', 'talk', mood]} onclick={() => (shown = total)}>
  <span class="sr-only">{lines.join(' ')}</span>
  <span aria-hidden="true">
    {#each typed as parts}
      <span class="talk-line">{#each parts as p}<span class={{ money: p.money }}>{p.on}</span><span class="unsaid">{p.off}</span>{/each}</span>
    {/each}
    {#if shown >= total}<span class="talk-end">▼</span>{/if}
  </span>
</button>
