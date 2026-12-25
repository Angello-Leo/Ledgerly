<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { addCategory } from '../store.svelte.js';

  let { onAdded } = $props();
  let label = $state('');
  let color = $state('#f59e0b');

  function add() {
    const id = addCategory(label, color);
    if (!id) return;
    label = '';
    onAdded?.(id);
  }
</script>

<div class="flex" style="gap:8px">
  <input
    class="input"
    type="text"
    maxlength="30"
    placeholder="New category name"
    aria-label="New category name"
    bind:value={label}
    onkeydown={(e) => e.key === 'Enter' && add()}
  />
  <input type="color" bind:value={color} aria-label="Category color" style="width:44px;height:38px;border:none;background:none" />
  <button class="btn" type="button" onclick={add}>Add</button>
</div>
