<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  let { value = $bindable(''), ...rest } = $props();
  let show = $state(false);
</script>

<div style="position:relative">
  <input class="input" style="padding-right:44px" type={show ? 'text' : 'password'} bind:value {...rest} />
  <button
    type="button"
    onclick={() => (show = !show)}
    aria-label={show ? 'Hide password' : 'Show password'}
    title={show ? 'Hide password' : 'Show password'}
    style="position:absolute;right:6px;top:50%;transform:translateY(-50%);display:flex;padding:6px;border:none;background:none;color:var(--muted)"
  >
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {#if show}<path d="M4 4l16 16" />{/if}
    </svg>
  </button>
</div>
