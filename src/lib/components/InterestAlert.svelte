<script>
  import Modal from './Modal.svelte';
  import { app } from '../store.svelte.js';
  import { remaining, markInterestSeen } from '../debts.js';
  import { fmt } from '../format.js';

  let { debts = [] } = $props();
  const code = $derived(app.settings.currency || 'PHP');
  const added = (d) => d.charges.slice(d.chargesSeen || 0).reduce((s, c) => s + c.amount, 0);
</script>

<Modal title="Interest added" onClose={markInterestSeen}>
  {#each debts as d (d.id)}
    <div style="padding:10px 0;border-bottom:1px solid var(--border);overflow-wrap:anywhere">
      <b>{d.name}</b>
      <div style="font-size:13px">+{fmt(added(d), code)} interest ({d.charges.length - (d.chargesSeen || 0)}×)</div>
      <div class="muted" style="font-size:13px">Now owes you {fmt(remaining(d), code)}</div>
    </div>
  {/each}
  <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:14px" onclick={markInterestSeen}>Got it</button>
</Modal>
