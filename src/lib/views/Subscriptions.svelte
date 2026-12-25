<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { app, updateSettings } from '../store.svelte.js';
  import { chargeDueSubscriptions, nextPayment, isoDate, FREQUENCIES } from '../subscriptions.js';
  import Icon from '../components/Icon.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { fmt } from '../format.js';
  import WalletPicker from '../components/WalletPicker.svelte';
  import { walletName } from '../wallets.js';
  import { formatDate } from '../date.js';

  const code = $derived(app.settings.currency || 'PHP');
  const subs = $derived(app.settings.subscriptions || []);
  const perMonth = { weekly: 52 / 12, monthly: 1, yearly: 1 / 12 };
  const monthlyCost = $derived(subs.filter((s) => s.active).reduce((t, s) => t + s.amount * perMonth[s.frequency], 0));

  let name = $state('');
  let price = $state('');
  let frequency = $state('monthly');
  let start = $state(isoDate());
  let error = $state('');
  let wallet = $state('');

  async function add(e) {
    e.preventDefault();
    const amount = parseFloat(price);
    if (!name.trim() || !(amount > 0) || !start || !wallet) {
      error = 'Enter a name, a price above zero, a date and a wallet.';
      return;
    }
    error = '';
    const sub = { id: Date.now().toString(36), name: name.trim(), amount, wallet, frequency, start, last: '', active: true };
    await updateSettings({ subscriptions: [...subs, sub] });
    name = '';
    price = '';
    await chargeDueSubscriptions();
  }

  async function toggle(sub) {
    // Resuming does not charge for the time it was paused.
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const yesterday = isoDate(d);
    await updateSettings({
      subscriptions: subs.map((s) =>
        s.id !== sub.id ? s : { ...s, active: !s.active, last: !s.active && s.last < yesterday ? yesterday : s.last }
      )
    });
    await chargeDueSubscriptions();
  }

  function remove(sub) {
    if (confirm(`Remove ${sub.name}? Past payments stay in your expenses.`)) {
      updateSettings({ subscriptions: subs.filter((s) => s.id !== sub.id) });
    }
  }
</script>

<div class="topbar">
  <div>
    <h1>Subscriptions</h1>
    <div class="sub">About {fmt(monthlyCost, code)} per month, deducted automatically</div>
  </div>
</div>

<form class="card card-pad" style="margin-bottom:16px" onsubmit={add}>
  <div class="row">
    <div class="field">
      <label for="sn">Name</label>
      <input id="sn" class="input" type="text" bind:value={name} placeholder="e.g. Spotify" />
    </div>
    <div class="field">
      <label for="sp">Price</label>
      <input id="sp" class="input" type="number" min="0" step="0.01" bind:value={price} placeholder="0.00" />
    </div>
  </div>
  <div class="row">
    <div class="field">
      <label for="sf">How often do you pay?</label>
      <select id="sf" class="select" bind:value={frequency}>
        {#each Object.entries(FREQUENCIES) as [value, label]}
          <option {value}>{label}</option>
        {/each}
      </select>
    </div>
    <div class="field">
      <label for="sd">First payment date</label>
      <input id="sd" class="input" type="date" bind:value={start} />
    </div>
  </div>
  <WalletPicker bind:value={wallet} label="Which wallet will you use?" />
  <div class="muted" style="font-size:12.5px;margin-bottom:10px">
    Today or an earlier date is deducted right away, including any payments since then.
  </div>
  {#if error}<div style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
  <button class="btn btn-primary" type="submit"><Icon name="plus" size={16} /> Add subscription</button>
</form>

<div class="card card-pad">
  {#each subs as s (s.id)}
    <div class="tx">
      <div class="tx-icon" style="background:var(--brand-soft);color:var(--brand-strong)"><Icon name="repeat" size={15} /></div>
      <div class="tx-main">
        <div class="tx-title">{s.name}</div>
        <div class="tx-meta">{FREQUENCIES[s.frequency]} · {walletName(s.wallet)} · {s.active ? 'next ' + formatDate(nextPayment(s)) : 'paused'}</div>
      </div>
      <div class="tx-amt">{fmt(s.amount, code)}</div>
      <button class="btn btn-sm" onclick={() => toggle(s)}>{s.active ? 'Pause' : 'Resume'}</button>
      <button class="tx-del" title="Remove" aria-label="Remove" onclick={() => remove(s)}>
        <Icon name="trash" size={15} />
      </button>
    </div>
  {:else}
    <EmptyState title="No subscriptions yet" sub="Add one above and it will be deducted on schedule." icon="repeat" />
  {/each}
</div>
