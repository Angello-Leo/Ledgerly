<script>
  import { app } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import Modal from '../components/Modal.svelte';
  import WalletPicker from '../components/WalletPicker.svelte';
  import { allDebts, remaining, dueText, isUrgent, daysLeft, saveDebt, removeDebt, payDebt, totalDue, interestOf, setInterest, nextInterest, EVERY, walletOfDebt } from '../debts.js';
  import { fmt } from '../format.js';
  import { formatDate } from '../date.js';
  import { allWallets, walletName } from '../wallets.js';
  import { dayKey } from '../goals.js';

  const KINDS = { owe: 'I owe', owed: 'Owed to me' };
  const code = $derived(app.settings.currency || 'PHP');

  let kind = $state('owe');
  let editing = $state(null); // the debt in the form
  let lendWallet = $state('');
  let paying = $state(null);
  let payAmount = $state('');
  let payWallet = $state('');
  let record = $state(true);
  let error = $state('');

  const exists = (id) => allWallets().some((w) => w.id === id);
  const list = $derived(allDebts().filter((d) => d.kind === kind));
  const open = $derived(list.filter((d) => remaining(d) > 0).sort((a, b) => a.due.localeCompare(b.due)));
  const done = $derived(list.filter((d) => remaining(d) <= 0));
  const total = $derived(open.reduce((s, d) => s + remaining(d), 0));
  // Minus and red for what you owe, plus and green for what is owed to you.
  const sign = $derived(kind === 'owe' ? '−' : '+');
  const tone = $derived(kind === 'owe' ? 'var(--bad)' : 'var(--good)');
  const dateOf = (due) => formatDate(new Date(`${due}T12:00:00`));

  function startForm(debt) {
    error = '';
    editing = debt ? { ...debt, amount: String(debt.amount) } : { kind, name: '', amount: '', due: '', note: '' };
    lendWallet = app.transactions.find((t) => t.id === debt?.txId)?.wallet || '';
  }

  function submitDebt(e) {
    e.preventDefault();
    const amount = parseFloat(editing.amount);
    if (!editing.name.trim()) error = 'Enter a name.';
    else if (!(amount > 0)) error = 'Enter an amount greater than zero.';
    else if (!editing.due) error = 'Pick a due date.';
    else if (editing.kind === 'owed' && !editing.id && !lendWallet) error = 'Choose the wallet the money came from.';
    else if (editing.kind === 'owe' && !exists(editing.wallet)) error = 'Choose the wallet you will pay from.';
    else {
      saveDebt({ ...editing, name: editing.name.trim(), amount }, lendWallet);
      kind = editing.kind;
      editing = null;
    }
  }

  function startPay(debt) {
    error = '';
    payAmount = String(remaining(debt));
    payWallet = debt.kind === 'owe' && exists(debt.wallet) ? debt.wallet : '';
    record = true;
    paying = debt;
  }

  function submitPay(e) {
    e.preventDefault();
    const amount = parseFloat(payAmount);
    if (!(amount > 0)) error = 'Enter an amount greater than zero.';
    else if (record && !payWallet) error = 'Choose a wallet.';
    else {
      payDebt(paying, amount, record ? payWallet : null);
      paying = null;
    }
  }

  let charging = $state(null); // overdue debt getting interest
  let rule = $state(null);

  function startInterest(debt) {
    error = '';
    const old = debt.interest;
    rule = { type: old?.type || 'percent', value: old ? String(old.value) : '', every: old?.every || 'monthly', start: dayKey() };
    charging = debt;
  }

  function submitInterest(e) {
    e.preventDefault();
    const value = parseFloat(rule.value);
    if (!(value > 0)) error = 'Enter how much the interest is.';
    else if (rule.type === 'percent' && value > 100) error = 'Enter 100% or less.';
    else if (!rule.start || rule.start < dayKey() || rule.start <= charging.due) error = 'Pick today or a later date.';
    else if (charging.charges?.some((c) => dayKey(new Date(c.date)) >= rule.start)) error = 'Interest was already added today. Pick a later date.';
    else {
      setInterest(charging.id, { type: rule.type, value, every: rule.every, start: rule.start, count: 0 });
      charging = null;
    }
  }

  function stopInterest() {
    setInterest(charging.id, null);
    charging = null;
  }

  const ruleText = (d) =>
    `${d.interest.type === 'percent' ? `${d.interest.value}%` : fmt(d.interest.value, code)} every ${EVERY[d.interest.every]}`;

  function remove(debt) {
    removeDebt(debt.id);
  }
</script>

<div class="topbar">
  <div>
    <h1>Debts</h1>
    <div class="sub">What you owe and what others owe you</div>
  </div>
  <button class="btn btn-primary" onclick={() => startForm()}><Icon name="plus" size={16} /> Add debt</button>
</div>

<div class="seg" style="margin-bottom:16px">
  {#each Object.entries(KINDS) as [id, label]}
    <button class={kind === id ? 'on' : ''} aria-pressed={kind === id} onclick={() => (kind = id)}>{label}</button>
  {/each}
</div>

<div class="card card-pad">
  <div class="card-head">
    <div class="card-title">{kind === 'owe' ? 'Still to pay' : 'Still to collect'}</div>
    <b class="mono" style="color:{tone}">({sign}{fmt(total, code)})</b>
  </div>
  {#each open as d (d.id)}
    <div class="flex between wrap" style="gap:10px;padding:12px 0;border-top:1px solid var(--border)">
      <div style="min-width:0">
        <b>{d.name}</b>
        <div style="font-size:12.5px;color:{daysLeft(d.due) < 0 ? 'var(--bad)' : isUrgent(d) ? 'var(--warn)' : 'var(--muted)'}">
          {dueText(d)} · {dateOf(d.due)}
        </div>
        {#if exists(walletOfDebt(d))}<div class="muted" style="font-size:12.5px">{d.kind === 'owe' ? 'Pay from' : 'Lent from'} {walletName(walletOfDebt(d))}</div>{/if}
        {#if d.note}<div class="muted" style="font-size:12.5px">{d.note}</div>{/if}
        {#if interestOf(d) > 0}<div style="font-size:12.5px;color:var(--warn)">Includes {fmt(interestOf(d), code)} interest</div>{/if}
        {#if d.interest}<div class="muted" style="font-size:12.5px">{ruleText(d)} · next {formatDate(nextInterest(d))}</div>{/if}
      </div>
      <div class="flex wrap" style="gap:8px">
        <div style="text-align:right">
          <b class="mono" style="color:{tone}">({sign}{fmt(remaining(d), code)})</b>
          {#if d.paid > 0}<div class="muted" style="font-size:11.5px">of {fmt(totalDue(d), code)}</div>{/if}
        </div>
        {#if d.kind === 'owed' && (d.interest || daysLeft(d.due) < 0)}
          <button class="btn btn-sm" onclick={() => startInterest(d)}>{d.interest ? 'Interest' : 'Add interest'}</button>
        {/if}
        <button class="btn btn-sm" onclick={() => startPay(d)}>{kind === 'owe' ? 'Pay' : 'Received'}</button>
        <button class="btn-icon btn-ghost" onclick={() => startForm(d)} aria-label="Edit {d.name}"><Icon name="edit" size={15} /></button>
        <button class="btn-icon btn-ghost" onclick={() => remove(d)} aria-label="Delete {d.name}"><Icon name="trash" size={15} /></button>
      </div>
    </div>
  {:else}
    <div class="muted" style="font-size:13.5px">No open debts here.</div>
  {/each}
</div>

{#if done.length}
  <div class="card card-pad mt">
    <div class="card-title">Settled</div>
    {#each done as d (d.id)}
      <div class="flex between" style="gap:10px;padding:8px 0">
        <span>{d.name}</span>
        <span class="flex" style="gap:8px">
          <span class="muted mono">{fmt(totalDue(d), code)}</span>
          <button class="btn-icon btn-ghost" onclick={() => remove(d)} aria-label="Delete {d.name}"><Icon name="trash" size={15} /></button>
        </span>
      </div>
    {/each}
  </div>
{/if}

{#if editing}
  <Modal title={editing.id ? 'Edit debt' : 'Add debt'} onClose={() => (editing = null)}>
    <form onsubmit={submitDebt} novalidate>
      {#if !editing.id}
        <div class="seg" style="width:100%;margin-bottom:14px">
          {#each Object.entries(KINDS) as [id, label]}
            <button type="button" class={editing.kind === id ? 'on' : ''} aria-pressed={editing.kind === id} onclick={() => (editing.kind = id)} style="flex:1">{label}</button>
          {/each}
        </div>
      {/if}
      <div class="field">
        <label for="dn">{editing.kind === 'owe' ? 'Who do you owe?' : 'Who owes you?'}</label>
        <input id="dn" class="input" type="text" maxlength="40" bind:value={editing.name} />
      </div>
      <div class="field">
        <label for="da">Amount</label>
        <input id="da" class="input" type="number" min="0" step="0.01" placeholder="0.00" bind:value={editing.amount} />
      </div>
      {#if editing.kind === 'owed' && (!editing.id || editing.txId)}
        <WalletPicker bind:value={lendWallet} label="Which wallet did the money come from?" />
      {:else if editing.kind === 'owe'}
        <WalletPicker bind:value={() => editing.wallet || '', (v) => (editing.wallet = v)} label="Which wallet will you pay from?" />
        <p class="muted" style="font-size:12.5px;margin:0 0 14px">Your balance only changes when you pay.</p>
      {/if}
      <div class="field">
        <label for="dd">Due date</label>
        <input id="dd" class="input" type="date" bind:value={editing.due} />
      </div>
      <div class="field">
        <label for="do">Note (optional)</label>
        <input id="do" class="input" type="text" bind:value={editing.note} />
      </div>
      {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
      <button class="btn btn-primary" type="submit" style="width:100%;justify-content:center">Save</button>
    </form>
  </Modal>
{/if}

{#if charging}
  <Modal title={`Interest for ${charging.name}`} onClose={() => (charging = null)}>
    <form onsubmit={submitInterest} novalidate>
      <div class="seg" style="width:100%;margin-bottom:14px">
        <button type="button" style="flex:1" class={rule.type === 'percent' ? 'on' : ''} aria-pressed={rule.type === 'percent'} onclick={() => (rule.type = 'percent')}>Percent</button>
        <button type="button" style="flex:1" class={rule.type === 'fixed' ? 'on' : ''} aria-pressed={rule.type === 'fixed'} onclick={() => (rule.type = 'fixed')}>Fixed amount</button>
      </div>
      <div class="field">
        <label for="iv">{rule.type === 'percent' ? 'Percent of the unpaid amount' : 'Amount to add each time'}</label>
        <input id="iv" class="input" type="number" inputmode="decimal" min="0" step="0.01" bind:value={rule.value} />
      </div>
      <div class="field">
        <label for="ie">How often does it increase?</label>
        <select id="ie" class="select" bind:value={rule.every}>
          <option value="daily">Every day</option>
          <option value="weekly">Every week</option>
          <option value="monthly">Every month</option>
        </select>
      </div>
      <div class="field">
        <label for="is">First increase on</label>
        <input id="is" class="input" type="date" min={dayKey()} bind:value={rule.start} />
      </div>
      {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
      <button class="btn btn-primary" type="submit" style="width:100%;justify-content:center">Save interest</button>
      {#if charging.interest}<button class="btn btn-ghost" type="button" style="width:100%;justify-content:center;margin-top:6px" onclick={stopInterest}>Stop interest</button>{/if}
    </form>
  </Modal>
{/if}

{#if paying}
  <Modal title={paying.kind === 'owe' ? `Pay ${paying.name}` : `Payment from ${paying.name}`} onClose={() => (paying = null)}>
    <form onsubmit={submitPay} novalidate>
      <div class="field">
        <label for="pa">Amount</label>
        <input id="pa" class="input" type="number" min="0" step="0.01" bind:value={payAmount} />
      </div>
      {#if record}
        <WalletPicker bind:value={payWallet} label={paying.kind === 'owe' ? 'Pay from which wallet?' : 'Add to which wallet?'} />
      {/if}
      <label class="flex" style="gap:8px;margin-bottom:14px;font-size:13px">
        <input type="checkbox" bind:checked={record} /> Update my wallet balance
      </label>
      {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
      <button class="btn btn-primary" type="submit" style="width:100%;justify-content:center">Confirm</button>
    </form>
  </Modal>
{/if}
