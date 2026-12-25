<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  let { segments = [], size = 170, thickness = 20, centerTop = '', centerSub = '' } = $props();
  let total = $derived(segments.reduce((s, x) => s + (x.value || 0), 0));
  let r = $derived((size - thickness) / 2);
  let c = $derived(2 * Math.PI * r);
  let arcs = $derived.by(() => {
    let off = 0;
    return segments
      .filter((s) => s.value > 0)
      .map((s) => {
        const frac = total ? s.value / total : 0;
        const len = frac * c;
        const a = { color: s.color, dash: `${len.toFixed(2)} ${(c - len).toFixed(2)}`, off: (-off).toFixed(2) };
        off += len;
        return a;
      });
  });
</script>

<div style="position:relative;width:{size}px;height:{size}px">
  <svg width={size} height={size} viewBox="0 0 {size} {size}">
    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" stroke-width={thickness} />
    {#each arcs as a}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={a.color}
        stroke-width={thickness}
        stroke-dasharray={a.dash}
        stroke-dashoffset={a.off}
        stroke-linecap="butt"
        transform="rotate(-90 {size / 2} {size / 2})"
      />
    {/each}
  </svg>
  {#if centerTop}
    <div style="position:absolute;inset:0;display:grid;place-content:center;text-align:center">
      <div style="font-size:20px;font-weight:700;letter-spacing:-0.02em">{centerTop}</div>
      {#if centerSub}<div style="font-size:11.5px;color:var(--muted);font-weight:600">{centerSub}</div>{/if}
    </div>
  {/if}
</div>
