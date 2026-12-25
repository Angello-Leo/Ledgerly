<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import Icon from './Icon.svelte';
  let { title = '', onClose, children } = $props();

  function onKey(e) {
    if (e.key === 'Escape') onClose?.();
  }
</script>

<svelte:window onkeydown={onKey} />

<div
  class="overlay"
  onclick={(e) => {
    if (e.target === e.currentTarget) onClose?.();
  }}
  role="presentation"
>
  <div class="modal" role="dialog" aria-modal="true" aria-label={title}>
    <div class="modal-head">
      <h3>{title}</h3>
      <button class="btn-icon btn-ghost" onclick={onClose} aria-label="Close">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>
    <div class="modal-body">
      {@render children?.()}
    </div>
  </div>
</div>
