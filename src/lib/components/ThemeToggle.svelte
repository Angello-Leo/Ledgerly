<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { theme, toggleTheme } from '../theme.svelte.js';
  import Icon from './Icon.svelte';
  let { size = 18 } = $props();
</script>

<button class="btn-icon btn-ghost" onclick={toggleTheme} aria-label="Toggle theme" title="Toggle light / dark">
  {#if theme.value === 'dark'}
    <Icon name="sun" {size} />
  {:else}
    <Icon name="moon" {size} />
  {/if}
</button>
