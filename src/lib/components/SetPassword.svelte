<script>
  import Modal from './Modal.svelte';
  import { setPassword } from '../sync.svelte.js';

  let password = $state('');
  let again = $state('');
  let error = $state('');
  let busy = $state(false);

  async function submit(e) {
    e.preventDefault();
    if (password !== again) {
      error = 'The passwords do not match.';
      return;
    }
    busy = true;
    error = '';
    try {
      await setPassword(password);
    } catch (err) {
      error = err.message;
    } finally {
      busy = false;
    }
  }
</script>

<Modal title="Create your password">
  <p class="muted" style="font-size:13.5px;margin:0 0 14px">You will use it with your email to sign in next time.</p>
  <form onsubmit={submit}>
    <div class="field">
      <label for="np">New password</label>
      <input id="np" class="input" type="password" autocomplete="new-password" minlength="8" required bind:value={password} />
    </div>
    <div class="field">
      <label for="np2">Type it again</label>
      <input id="np2" class="input" type="password" autocomplete="new-password" minlength="8" required bind:value={again} />
    </div>
    {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
    <button class="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
  </form>
</Modal>
