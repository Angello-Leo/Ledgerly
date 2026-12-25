<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  // Vertical bar chart for monthly series. data: [{ label, value }]
  let { data = [], height = 220, format = (v) => v, color = 'var(--brand)' } = $props();
  let max = $derived(Math.max(1, ...data.map((d) => d.value || 0)));
  let W = 640;
  let padX = 18;
  let padTop = 12;
  let padBottom = 26;
  let innerH = $derived(height - padTop - padBottom);
  let innerW = $derived(W - padX * 2);
  let slot = $derived(data.length ? innerW / data.length : innerW);
  let bw = $derived(Math.min(34, slot * 0.5));
  let bars = $derived(
    data.map((d, i) => {
      const val = Number.isFinite(d.value) ? d.value : 0;
      const h = (val / max) * innerH;
      const x = padX + i * slot + (slot - bw) / 2;
      const y = padTop + (innerH - h);
      return { ...d, value: val, x, y, h, cy: padTop + innerH, cx: x + bw / 2 };
    })
  );
</script>

<svg style="display:block;width:100%;height:{height}px" viewBox="0 0 {W} {height}" preserveAspectRatio="none">
  <line x1={padX} y1={padTop + innerH} x2={W - padX} y2={padTop + innerH} stroke="var(--border)" stroke-width="1" />
  {#each bars as b, i}
    <rect x={b.x} y={b.y} width={bw} height={Math.max(0, b.h)} rx="4" fill={b.color || color} opacity={b.value ? 0.92 : 0.25} />
    <text x={b.cx} y={b.cy + 16} text-anchor="middle" font-size="11" fill="var(--muted)" font-weight="600">{b.label}</text>
    {#if b.value && slot >= 30}
      <text x={b.cx} y={b.y - 6} text-anchor="middle" font-size="10.5" fill="var(--muted)" font-weight="700">{format(b.value)}</text>
    {/if}
  {/each}
</svg>
