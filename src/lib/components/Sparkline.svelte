<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  let { values = [], height = 38, color = 'var(--brand)', width = 200 } = $props();
  let path = $derived.by(() => {
    if (values.length < 2) return '';
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const step = width / (values.length - 1);
    const pts = values.map((v, i) => [(i * step).toFixed(1), (height - ((v - min) / span) * (height - 6) - 3).toFixed(1)]);
    return 'M' + pts.map((p) => p.join(',')).join(' L');
  });
  let area = $derived(path ? path + ` L ${width},${height} L 0,${height} Z` : '');
</script>

<svg style="display:block;width:100%;height:{height}px" viewBox="0 0 {width} {height}" preserveAspectRatio="none">
  <path d={area} fill={color} opacity="0.12" />
  <path d={path} fill="none" stroke={color} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
</svg>
