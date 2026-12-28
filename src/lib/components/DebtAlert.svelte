<script>
  import Modal from './Modal.svelte';
  import { app } from '../store.svelte.js';
  import { remaining, dueText, daysLeft } from '../debts.js';
  import { fmt } from '../format.js';

  let { debts = [], onClose } = $props();
  const code = $derived(app.settings.currency || 'PHP');

  function view() {
    location.hash = '#/debts';
    onClose();
  }
</script>

<Modal title="Debt reminder" {onClose}>
  {#each debts as d (d.id)}
    <div class="flex between" style="gap:12px;padding:10px 0;border-bottom:1px solid var(--border)">
      <div>
        <b>{d.kind === 'owe' ? `You owe ${d.name}` : `${d.name} owes you`}</b>
        <div style="font-size:12.5px;color:{daysLeft(d.due) <= 0 ? 'var(--bad)' : 'var(--warn)'}">{dueText(d)}</div>
      </div>
      <b class="mono">{fmt(remaining(d), code)}</b>
    </div>
  {/each}
  <div class="flex between" style="margin-top:14px">
    <button class="btn btn-ghost" onclick={onClose}>Got it</button>
    <button class="btn btn-primary" onclick={view}>View debts</button>
  </div>
</Modal>
