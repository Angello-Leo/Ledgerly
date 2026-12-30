<script>
  import { app, updateSettings, addTransaction } from '../store.svelte.js';
  import Icon from '../components/Icon.svelte';
  import Modal from '../components/Modal.svelte';
  import WalletPicker from '../components/WalletPicker.svelte';
  import { goalProgress, targetFor, dayKey, projectGoal, shortfall } from '../goals.js';
  import CheckIn from '../components/CheckIn.svelte';
  import GoalGame from '../components/GoalGame.svelte';
  import { allWallets, balanceOf } from '../wallets.js';
  import { PERIODS, convertAmount } from '../period.js';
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

  const num = (v) => Math.max(0, parseFloat(v) || 0);
  const projection = $derived(
    form && num(form.allowance) > 0
      ? projectGoal({ allowance: num(form.allowance), extra: num(form.extra), every: form.allowanceEvery })
      : null
  );
  const wanted = $derived(form ? (form.amount === '' ? projection?.amount || 0 : num(form.amount)) : 0);
  const missing = $derived(projection ? shortfall(wanted, projection) : 0);

  // Does the saved goal still fit the current allowance?
  const current = $derived(
    app.settings.monthlyIncome > 0
      ? projectGoal({ allowance: app.settings.monthlyIncome, extra: app.settings.extraIncome || 0, every: app.settings.allowanceEvery || 'monthly' })
      : null
  );
  const behind = $derived(goal && current ? shortfall(goal.amount, current) : 0);

  function editGoal() {
    error = '';
    form = {
      allowance: String(app.settings.monthlyIncome || ''),
      allowanceEvery: app.settings.allowanceEvery || 'monthly',
      extra: String(app.settings.extraIncome || ''),
      amount: goal ? String(goal.amount) : '',
      already: String(goal?.already || ''),
      start: goal?.start || dayKey()
    };
  }

  // Weekly <-> monthly: convert what is typed in, and remember it so switching back is exact.
  function switchEvery(to) {
    const from = form.allowanceEvery;
    if (from === to) return;
    const before = { allowance: form.allowance, extra: form.extra };
    const last = form.switched;
    const back = last && last.from === to && last.after.allowance === before.allowance && last.after.extra === before.extra;
    const convert = (v) => (num(v) > 0 ? String(convertAmount(num(v), from, to)) : '');
    const after = back ? last.before : { allowance: convert(before.allowance), extra: convert(before.extra) };
    form.allowance = after.allowance;
    form.extra = after.extra;
    form.allowanceEvery = to;
    form.switched = { from, before, after };
  }

  function saveGoal(e) {
    e.preventDefault();
    if (!projection) error = 'Enter your allowance first.';
    else if (!(wanted > 0)) error = 'Your spending uses up your allowance. Spend less or add another source of income.';
    else if (missing > 0) error = 'This goal is not reachable yet. Lower it or add more income.';
    else if (!form.start) error = 'Pick a start date.';
    else {
      updateSettings({
        monthlyIncome: num(form.allowance),
        allowanceEvery: form.allowanceEvery,
        extraIncome: num(form.extra),
        goal: { amount: wanted, every: form.allowanceEvery, start: form.start, already: num(form.already), cheered: goal?.cheered || 0 }
      });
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

<CheckIn />

<div class="card card-pad mt">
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
      <div><div class="muted">Per {noun}</div><b class="mono">{fmt(targetFor(goal, goal.every), code)}</b></div>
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
    <p class="muted" style="font-size:13.5px">Tell us your allowance and Ledgerly projects what you can save in a year.</p>
    <button class="btn btn-primary" onclick={editGoal}>Set a goal</button>
  {/if}
</div>

{#if goal}
  {#if behind > 0}
    <div class="unreachable mt" role="status">
      Your allowance no longer reaches this goal. Add {fmt(behind, code)} per {PERIODS[app.settings.allowanceEvery || 'monthly'].noun} in allowance or other income, or edit the goal.
    </div>
  {/if}
  <GoalGame {progress} amount={goal.amount} />
{/if}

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
        <label for="al">1. How much is your allowance?</label>
        <input id="al" class="input" type="number" inputmode="decimal" min="0" placeholder="0.00" bind:value={form.allowance} />
      </div>
      <div class="seg" style="width:100%;margin-bottom:14px">
        {#each Object.entries(PERIODS) as [id, p]}
          <button type="button" class={form.allowanceEvery === id ? 'on' : ''} aria-pressed={form.allowanceEvery === id} onclick={() => switchEvery(id)} style="flex:1">{p.label}</button>
        {/each}
      </div>
      {#if form.switched && num(form.switched.before.allowance) > 0}
        <p class="muted" style="font-size:13px">
          Converted from {fmt(num(form.switched.before.allowance), code)} every {PERIODS[form.switched.from].noun} to {fmt(num(form.allowance), code)} every {PERIODS[form.allowanceEvery].noun}.
        </p>
      {/if}
      <div class="field">
        <label for="ex">Other income per {PERIODS[form.allowanceEvery].noun} (optional)</label>
        <input id="ex" class="input" type="number" inputmode="decimal" min="0" placeholder="e.g. sideline" bind:value={form.extra} />
      </div>
      {#if projection}
        <div class="projection">
          <div class="muted">Projected savings in one year</div>
          <b class="mono">{fmt(projection.amount, code)}</b>
          <div class="muted">
            Suggestion: save {fmt(targetFor(projection, form.allowanceEvery), code)} every {PERIODS[form.allowanceEvery].noun} (20% of your {num(form.extra) > 0 ? 'income' : 'allowance'})
          </div>
        </div>
        <div class="field">
          <label for="ga">2. Want a different goal? (optional)</label>
          <input id="ga" class="input" type="number" inputmode="decimal" min="0" placeholder={String(projection.amount)} bind:value={() => form.amount, (v) => (form.amount = v ?? '')} />
        </div>
        {#if missing > 0}
          <div role="alert" class="unreachable">
            Not reachable yet. You need {fmt(missing, code)} more every {PERIODS[form.allowanceEvery].noun}: ask for a higher allowance or add another source of income.
            <button type="button" class="btn btn-sm" onclick={() => (form.amount = '')}>Use projected goal</button>
          </div>
        {/if}
      {/if}
      {#if wanted > 0}
        <p class="muted" style="font-size:13px">That's {fmt(targetFor({ amount: wanted }, form.allowanceEvery), code)} every {PERIODS[form.allowanceEvery].noun}.</p>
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