<script>
  import SignInForm from './SignInForm.svelte';
  import { sync, syncNow, signOut } from '../sync.svelte.js';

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
  <div class="card-title">Sync between phone and computer</div>
  <div class="hr"></div>
  {#if sync.email}
    <div class="flex between wrap" style="gap:10px">
      <div>
        <div style="font-weight:600;font-size:13.5px">Signed in as {sync.email}</div>
        <div class="muted" style="font-size:12px" aria-live="polite">{status}</div>
      </div>
      <div class="flex" style="gap:8px">
        <button class="btn btn-sm" onclick={syncNow} disabled={sync.busy}>Sync now</button>
        <button class="btn btn-sm" onclick={signOut}>Sign out</button>
      </div>
    </div>
    <div class="muted" style="font-size:12px;margin-top:10px">Signing out keeps a copy of your data on this device.</div>
  {:else}
    <p class="muted" style="font-size:13px;margin:0 0 12px">
      Sign in here and on your other device to see the same data on both.
    </p>
    <div style="max-width:360px"><SignInForm /></div>
  {/if}
</div>
