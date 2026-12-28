<script>
  import { addCategory } from '../store.svelte.js';

  let { onAdded, onCancel } = $props();
  const COLORS = ['#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#3b82f6', '#14b8a6', '#22c55e', '#64748b'];
  let label = $state('');
  let color = $state(COLORS[0]);
  let error = $state('');

  function add() {
    const id = addCategory(label, color);
    if (!id) {
      error = 'Type a name for the category.';
      return;
    }
    label = '';
    error = '';
    onAdded?.(id);
  }
</script>

<div style="border:1px solid var(--border-strong);border-radius:12px;padding:12px">
  <div style="font-weight:700;font-size:13.5px;margin-bottom:8px">New category</div>
  <input
    class="input"
    type="text"
    maxlength="30"
    placeholder="Name, e.g. Gym"
    aria-label="New category name"
    bind:value={label}
    onkeydown={(e) => e.key === 'Enter' && add()}
  />
  <div class="muted" style="font-size:12px;margin:10px 0 6px">Pick a color</div>
  <div class="flex wrap" style="gap:8px">
    {#each COLORS as c}
      <button
        type="button"
        aria-label="Color {c}"
        aria-pressed={color === c}
        onclick={() => (color = c)}
        style="width:28px;height:28px;border-radius:50%;cursor:pointer;background:{c};border:3px solid {color === c ? 'var(--text)' : 'transparent'}"
      ></button>
    {/each}
  </div>
  {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-top:8px">{error}</div>{/if}
  <div class="flex" style="gap:8px;margin-top:12px;justify-content:flex-end">
    {#if onCancel}<button class="btn btn-ghost btn-sm" type="button" onclick={onCancel}>Cancel</button>{/if}
    <button class="btn btn-primary btn-sm" type="button" onclick={add}>Save category</button>
  </div>
</div>
