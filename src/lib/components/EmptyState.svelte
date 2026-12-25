<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import Icon from './Icon.svelte';
  let { title = '', sub = '', icon = 'wallet', children } = $props();
</script>

<div class="empty">
  <Icon name={icon} size={46} />
  <div class="big">{title}</div>
  {#if sub}<div>{sub}</div>{/if}
  {#if children}<div class="mt">{@render children()}</div>{/if}
</div>
