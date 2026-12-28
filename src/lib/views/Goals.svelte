<script>
  import { app, updateSettings, addTransaction } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import Modal from '../components/Modal.svelte';
  import WalletPicker from '../components/WalletPicker.svelte';
  import { goalProgress, targetFor, dayKey } from '../goals.js';
  import { allWallets, balanceOf } from '../wallets.js';
  import { PERIODS } from '../period.js';
  import { fmt, pct } from '../format.js';
  import { formatDate } from '../date.js';

  const code = $derived(app.settings.currency || 'PHP');
  const goal = $derived(app.settings.goal);
  const progress = $derived(goal ? goalProgress(goal, app.transactions) : null);
  const noun = $derived(goal ? PERIODS[goal.every].noun : '');
  const plans = $derived(app.settings.plans || []);
  const money = $derived(allWallets().reduce((s, w) => s + balanceOf(w.id), 0));

  let form = $state(null); // goal being set
  let item = $state(null); // planned purchase being added
  let buying = $state(null);
  let wallet = $state('');
  let error = $state('');

  function editGoal() {
    error = '';
    form = goal
      ? { amount: String(goal.amount), every: goal.every, already: String(goal.already || ''), start: goal.start }
      : { amount: '', every: app.settings.budgetPeriod || 'monthly', already: '', start: dayKey() };
  }

  function saveGoal(e) {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!(amount > 0)) error = 'Enter how much you want to save.';
    else if (!form.start) error = 'Pick a start date.';
    else {
      updateSettings({ goal: { amount, every: form.every, start: form.start, already: Math.max(0, parseFloat(form.already) || 0) } });
      form = null;
    }
  }

  function removeGoal() {
    if (!confirm('Remove your goal and streak? Your transactions stay.')) return;
    updateSettings({ goal: null });
    form = null;
  }

  function savePlan(e) {
    e.preventDefault();
    const price = parseFloat(item.price);
    if (!item.name.trim()) error = 'Enter what you plan to buy.';
    else if (!(price > 0)) error = 'Enter a price greater than zero.';
    else {
      updateSettings({ plans: [...plans, { id: 'p_' + Date.now().toString(36), name: item.name.trim(), price }] });
      item = null;
    }
  }

  const removePlan = (id) => updateSettings({ plans: plans.filter((p) => p.id !== id) });

  function buy(e) {
    e.preventDefault();
    if (!wallet) {
      error = 'Choose a wallet.';
      return;
    }
    addTransaction({ type: 'expense', category: 'shopping', amount: buying.price, wallet, note: buying.name });
    removePlan(buying.id);
    buying = null;
  }
</script>

<div class="topbar">
  <div>
    <h1>Goals</h1>
    <div class="sub">Save for the year and plan what to buy</div>
  </div>
</div>

<div class="card card-pad">
  <div class="card-head">
    <div class="card-title">One-year savings goal</div>
    {#if goal}<button class="btn btn-sm" onclick={editGoal}>Edit</button>{/if}
  </div>
  {#if goal}
    <div class="mono" style="font-size:26px;font-weight:800">{fmt(progress.saved, code)}</div>
    <div class="muted" style="font-size:13px">of {fmt(goal.amount, code)} by {formatDate(progress.end)}</div>
    <div class="bar mt-s" role="progressbar" aria-label="Goal progress" aria-valuenow={Math.round(progress.share * 100)} aria-valuemin="0" aria-valuemax="100">
      <span style="width:{pct(progress.share)};background:var(--good)"></span>
    </div>
    <div class="goal-stats">
      <div><div class="muted">Per month</div><b class="mono">{fmt(targetFor(goal, 'monthly'), code)}</b></div>
      <div><div class="muted">Per week</div><b class="mono">{fmt(targetFor(goal, 'weekly'), code)}</b></div>
      <div><div class="muted">Streak</div><b>{progress.streak} {noun}{progress.streak === 1 ? '' : 's'}</b></div>
      <div><div class="muted">Best</div><b>{progress.best} {noun}{progress.best === 1 ? '' : 's'}</b></div>
    </div>
    <div style="font-size:13.5px;font-weight:650;color:{progress.saved >= goal.amount || progress.thisPeriod >= progress.target ? 'var(--good)' : 'var(--warn)'}">
      {#if progress.saved >= goal.amount}
        You reached your goal!
      {:else if progress.finished}
        This goal's year is over. Edit it to start a new one.
      {:else if progress.thisPeriod >= progress.target}
        This {noun} is done. You saved {fmt(progress.thisPeriod, code)}.
      {:else}
        Save {fmt(progress.target - Math.max(0, progress.thisPeriod), code)} more this {noun} to keep your streak going.
      {/if}
    </div>
  {:else}
    <p class="muted" style="font-size:13.5px">Set an amount to save in a year. Ledgerly splits it into weekly and monthly targets.</p>
    <button class="btn btn-primary" onclick={editGoal}>Set a goal</button>
  {/if}
</div>

<div class="card card-pad mt">
  <div class="card-head">
    <div class="card-title">Planned purchases</div>
    <button class="btn btn-sm" onclick={() => { error = ''; item = { name: '', price: '' }; }}><Icon name="plus" size={14} /> Add</button>
  </div>
  {#each plans as p (p.id)}
    <div class="flex between wrap" style="gap:8px;padding:10px 0;border-top:1px solid var(--border)">
      <div style="min-width:0;overflow-wrap:anywhere">
        <b>{p.name}</b>
        <div style="font-size:12.5px;color:{money >= p.price ? 'var(--good)' : 'var(--warn)'}">
          {money >= p.price ? 'You can afford this' : `${fmt(p.price - money, code)} short`}
        </div>
      </div>
      <div class="flex" style="gap:6px">
        <b class="mono">{fmt(p.price, code)}</b>
        <button class="btn btn-sm" onclick={() => { error = ''; wallet = ''; buying = p; }}>Bought</button>
        <button class="btn-icon btn-ghost" onclick={() => removePlan(p.id)} aria-label="Remove {p.name}"><Icon name="trash" size={15} /></button>
      </div>
    </div>
  {:else}
    <div class="muted" style="font-size:13.5px">Nothing planned yet.</div>
  {/each}
</div>

{#if form}
  <Modal title="One-year goal" onClose={() => (form = null)}>
    <form onsubmit={saveGoal} novalidate>
      <div class="field">
        <label for="ga">Amount to save in one year</label>
        <input id="ga" class="input" type="number" min="0" placeholder="50000" bind:value={form.amount} />
      </div>
      <div style="font-size:12.5px;font-weight:650;margin-bottom:6px">Count my streak by</div>
      <div class="seg" style="width:100%;margin-bottom:14px">
        {#each Object.entries(PERIODS) as [id, p]}
          <button type="button" class={form.every === id ? 'on' : ''} aria-pressed={form.every === id} onclick={() => (form.every = id)} style="flex:1">{p.label}</button>
        {/each}
      </div>
      {#if parseFloat(form.amount) > 0}
        <p class="muted" style="font-size:13px">That's {fmt(targetFor({ amount: parseFloat(form.amount) }, form.every), code)} every {PERIODS[form.every].noun}.</p>
      {/if}
      <div class="field">
        <label for="gs">Start date</label>
        <input id="gs" class="input" type="date" bind:value={form.start} />
      </div>
      <div class="field">
        <label for="gh">Already saved (optional)</label>
        <input id="gh" class="input" type="number" min="0" placeholder="0" bind:value={form.already} />
      </div>
      {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
      <button class="btn btn-primary" type="submit" style="width:100%;justify-content:center">Save goal</button>
      {#if goal}<button class="btn btn-ghost" type="button" style="width:100%;justify-content:center;margin-top:6px" onclick={removeGoal}>Remove goal</button>{/if}
    </form>
  </Modal>
{/if}

{#if item}
  <Modal title="Plan a purchase" onClose={() => (item = null)}>
    <form onsubmit={savePlan} novalidate>
      <div class="field">
        <label for="pn">What do you plan to buy?</label>
        <input id="pn" class="input" type="text" maxlength="50" bind:value={item.name} />
      </div>
      <div class="field">
        <label for="pp">Price</label>
        <input id="pp" class="input" type="number" min="0" step="0.01" placeholder="0.00" bind:value={item.price} />
      </div>
      {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
      <button class="btn btn-primary" type="submit" style="width:100%;justify-content:center">Save</button>
    </form>
  </Modal>
{/if}

{#if buying}
  <Modal title={`Bought ${buying.name}`} onClose={() => (buying = null)}>
    <form onsubmit={buy} novalidate>
      <WalletPicker bind:value={wallet} label="Which wallet did you use?" />
      {#if error}<div role="alert" style="color:var(--bad);font-size:12.5px;margin-bottom:10px">{error}</div>{/if}
      <button class="btn btn-primary" type="submit" style="width:100%;justify-content:center">Record {fmt(buying.price, code)}</button>
    </form>
  </Modal>
{/if}
