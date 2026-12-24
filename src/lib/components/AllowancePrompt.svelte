<script>
  import Modal from './Modal.svelte';
  import { app, updateSettings } from '../store.svelte.js';
  import { fmt } from '../format.js';
  import { periodOf } from '../period.js';

  let { month } = $props();
  const code = $derived(app.settings.currency || 'PHP');
  const period = $derived(periodOf(app.settings));

  let editing = $state(false);
  let amount = $state('');

  const keep = () => updateSettings({ allowanceConfirmed: month });

  function edit() {
    amount = String(app.settings.monthlyIncome);
    editing = true;
  }
  function save(e) {
    e.preventDefault();
    const value = parseFloat(amount);
    if (value >= 0) updateSettings({ monthlyIncome: value, allowanceConfirmed: month });
  }
</script>

<Modal title="New month" onClose={keep}>
  {#if editing}
    <form onsubmit={save}>
      <div class="field">
        <label for="na">New {period.label.toLowerCase()} allowance</label>
        <input id="na" class="input" type="number" min="0" step="0.01" required bind:value={amount} />
      </div>
      <button class="btn btn-primary" type="submit">Save</button>
    </form>
  {:else}
    <p style="margin:0 0 16px">
      Your allowance is set to <b>{fmt(app.settings.monthlyIncome, code)}</b> per {period.noun}. Continue with it this month, or edit it?
    </p>
    <div class="flex between">
      <button class="btn" onclick={edit}>Edit</button>
      <button class="btn btn-primary" onclick={keep}>Continue</button>
    </div>
  {/if}
</Modal>
