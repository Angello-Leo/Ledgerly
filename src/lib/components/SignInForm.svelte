<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import PasswordInput from './PasswordInput.svelte';
  import { signIn } from '../sync.svelte.js';

  let email = $state('');
  let password = $state('');
  let error = $state('');
  let busy = $state(false);

  async function submit(e) {
    e.preventDefault();
    busy = true;
    error = '';
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      error = err.message;
    } finally {
      busy = false;
    }
  }
</script>

<form onsubmit={submit}>
  <div class="field">
    <label for="si-email">Email</label>
    <input id="si-email" class="input" type="email" autocomplete="username" bind:value={email} required />
  </div>
  <div class="field">
    <label for="si-pass">Password</label>
    <PasswordInput id="si-pass" autocomplete="current-password" bind:value={password} required />
  </div>
  {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
  <button class="btn btn-primary" type="submit" disabled={busy} style="width:100%;justify-content:center">
    {busy ? 'Signing in…' : 'Sign in'}
  </button>
</form>
