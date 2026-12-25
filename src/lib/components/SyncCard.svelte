<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { sync, syncNow, signOut } from '../sync.svelte.js';

  let leaving = $state(false);
  async function leave() {
    leaving = true;
    await signOut();
  }

  const time = (ts) => new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const status = $derived(
    sync.busy
      ? 'Syncing…'
      : sync.error === 'offline'
        ? "You're offline. Changes will sync when you reconnect."
        : sync.error
          ? `Couldn't sync: ${sync.error}`
          : sync.lastSynced
            ? `Up to date as of ${time(sync.lastSynced)}`
            : 'Waiting to sync…'
  );
</script>

<div class="card card-pad">
  <div class="card-title">Account &amp; sync</div>
  <div class="hr"></div>
  <div class="flex between wrap" style="gap:10px">
    <div>
      <div style="font-weight:600;font-size:13.5px">Signed in as {sync.email}</div>
      <div class="muted" style="font-size:12px" aria-live="polite">{status}</div>
    </div>
    <div class="flex" style="gap:8px">
      <button class="btn btn-sm" onclick={syncNow} disabled={sync.busy}>Sync now</button>
      <button class="btn btn-sm" onclick={leave} disabled={leaving}>{leaving ? 'Signing out…' : 'Sign out'}</button>
    </div>
  </div>
</div>
