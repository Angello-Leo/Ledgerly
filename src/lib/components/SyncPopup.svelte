<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import Icon from './Icon.svelte';
  import { sync, syncNow } from '../sync.svelte.js';

  // Changes normally go out within a second or two, so only speak up if they don't.
  let lingering = $state(false);
  $effect(() => {
    if (!sync.unsent) {
      lingering = false;
      return;
    }
    const t = setTimeout(() => (lingering = true), 6000);
    return () => clearTimeout(t);
  });

  const outOfSync = $derived(Boolean(sync.error) || lingering);
  let dismissed = $state(false);
  $effect(() => {
    if (!outOfSync) dismissed = false;
  });

  const reason = $derived(
    sync.error === 'offline' ? "You're offline." : sync.error || "Some changes haven't been sent yet."
  );
</script>

{#if outOfSync && !dismissed}
  <div class="card sync-popup" role="status">
    <span class="sync-popup-icon"><Icon name="alert" size={18} /></span>
    <div class="sync-popup-text">
      <strong>Not in sync</strong>
      <span class="muted">{reason}</span>
    </div>
    <button class="btn btn-primary btn-sm" onclick={syncNow} disabled={sync.busy}>
      {sync.busy ? 'Syncing…' : 'Sync now'}
    </button>
    <button class="sync-popup-close" aria-label="Dismiss" onclick={() => (dismissed = true)}>×</button>
  </div>
{/if}
