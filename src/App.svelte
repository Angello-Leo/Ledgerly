<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { onMount, untrack } from 'svelte';
  import { app, updateSettings } from './lib/store.svelte.js';
  import { sync, startSync } from './lib/sync.svelte.js';
  import PrivateGate from './lib/components/PrivateGate.svelte';
  import SyncPopup from './lib/components/SyncPopup.svelte';
  import { applyTheme } from './lib/theme.svelte.js';
  import { CURRENCIES } from './lib/format.js';
  import { PERIODS } from './lib/period.js';
  import { chargeDueSubscriptions } from './lib/subscriptions.js';
  import Season from './lib/components/Season.svelte';
  import Subscriptions from './lib/views/Subscriptions.svelte';
  import logo from './assets/logo.png';
  import SetPassword from './lib/components/SetPassword.svelte';
  import AllowancePrompt from './lib/components/AllowancePrompt.svelte';
  import { allowanceKey } from './lib/period.js';
  import Debts from './lib/views/Debts.svelte';
  import DebtAlert from './lib/components/DebtAlert.svelte';
  import UpdateLog from './lib/components/UpdateLog.svelte';
  import { hasSeenUpdate, markUpdateSeen } from './lib/changelog.js';
  import { urgentDebts, applyInterest, unseenInterest } from './lib/debts.js';
  import InterestAlert from './lib/components/InterestAlert.svelte';
  import Goals from './lib/views/Goals.svelte';
  import GoalsSoon from './lib/views/GoalsSoon.svelte';
  import { goalsOpen } from './lib/launch.svelte.js';
  import Footer from './lib/components/Footer.svelte';
  import Nav from './lib/components/Nav.svelte';
  import BgCanvas from './lib/components/BgCanvas.svelte';
  import Modal from './lib/components/Modal.svelte';
  import AddExpenseModal from './lib/components/AddExpenseModal.svelte';
  import Dashboard from './lib/views/Dashboard.svelte';
  import Expenses from './lib/views/Expenses.svelte';
  import Analytics from './lib/views/Analytics.svelte';
  import Budget from './lib/views/Budget.svelte';
  import Insights from './lib/views/Insights.svelte';
  import Settings from './lib/views/Settings.svelte';

  let route = $state('');
  let modalOpen = $state(false);
  let modalEdit = $state(null);
  let modalPreset = $state(null);
  let allowanceLater = $state(false);
  let showOnboard = $state(false);

  // onboarding form
  let obName = $state('');
  let obCurrency = $state('PHP');
  let obPeriod = $state('weekly');

  // Offer setup once, and only after checking what the account already has online.
  const checkedOnline = $derived(!sync.enabled || sync.lastSynced > 0 || sync.error !== '');
  let offered = false;
  $effect(() => {
    if (app.settings.onboarded) showOnboard = false;
    else if (!offered && sync.access === 'open' && app.ready && checkedOnline) {
      offered = true;
      showOnboard = true;
    }
  });

  // Ask about the allowance every Monday or on the 1st, or the first time the app is opened after that.
  let now = $state(new Date());
  const askAllowance = $derived(
    canAsk() &&
      app.settings.onboarded &&
      !app.settings.allowanceMuted &&
      app.settings.allowanceConfirmed !== allowanceKey(app.settings.allowanceEvery, now)
  );
  function canAsk() {
    return sync.access === 'open' && app.ready && checkedOnline;
  }

  // The update log shows once per version on each device.
  let updateSeen = $state(hasSeenUpdate());
  const showUpdate = $derived(canAsk() && app.settings.onboarded && !updateSeen);
  function closeUpdate() {
    markUpdateSeen();
    updateSeen = true;
  }

  // Debt reminders are checked once, each time the app is opened.
  let debtAlert = $state([]);
  let debtsChecked = false;
  $effect(() => {
    if (debtsChecked || !canAsk() || !app.settings.onboarded) return;
    debtsChecked = true;
    untrack(() => (debtAlert = urgentDebts()));
  });

  const interestNews = $derived(canAsk() && app.settings.onboarded ? unseenInterest() : []);

  // Deduct due subscriptions once the data is loaded (and synced, or known to be offline).
  const canCharge = $derived(sync.access === 'open' && app.ready && checkedOnline);
  $effect(() => {
    if (!canCharge) return;
    untrack(() => {
      chargeDueSubscriptions();
      applyInterest();
    });
    // Check again every minute, in case the app stays open past midnight.
    const timer = setInterval(() => {
      now = new Date();
      chargeDueSubscriptions();
      applyInterest();
    }, 60_000);
    return () => clearInterval(timer);
  });

  function parseHash() {
    const h = (location.hash || '').replace(/^#\/?/, '').trim();
    return h;
  }

  function openAdd(expense = null, preset = null) {
    modalPreset = preset;
    modalEdit = expense;
    modalOpen = true;
  }

  function finishOnboard() {
    if (!app.settings.onboarded) {
      updateSettings({
        name: obName.trim(),
        currency: obCurrency,
        budgetPeriod: obPeriod,
        onboarded: true
      });
    }
    showOnboard = false;
    closeUpdate(); // new people don't need a list of what changed
  }

  onMount(() => {
    applyTheme();
    route = parseHash();
    const onHash = () => (route = parseHash());
    window.addEventListener('hashchange', onHash);
    startSync();
    return () => window.removeEventListener('hashchange', onHash);
  });
</script>

<BgCanvas />
<Season />

{#if sync.access === 'checking'}
  <div style="display:grid;place-items:center;height:100vh;color:var(--muted)">
    <div class="flex"><img class="brand-logo" src={logo} alt="" /> Loading your planner…</div>
  </div>
{:else if sync.access === 'locked'}
  <PrivateGate />
{:else}
  <div class="app">
    <Nav {route} onNavigate={(id) => (location.hash = id ? '#/' + id : '#/')} />

    <main class="main">
      {#key route}
        {#if route === 'expenses'}
          <Expenses onAdd={openAdd} />
        {:else if route === 'analytics'}
          <Analytics onAdd={openAdd} />
        {:else if route === 'budget'}
          <Budget />
        {:else if route === 'subscriptions'}
          <Subscriptions />
        {:else if route === 'goals'}
          {#if goalsOpen()}
            <Goals />
          {:else}
            <GoalsSoon />
          {/if}
        {:else if route === 'debts'}
          <Debts />
        {:else if route === 'insights'}
          <Insights onAdd={openAdd} />
        {:else if route === 'settings'}
          <Settings />
        {:else}
          <Dashboard onAdd={openAdd} />
        {/if}
      {/key}
      <Footer />
    </main>
  </div>
  {#if sync.enabled}
    <SyncPopup />
  {/if}
{/if}

{#if modalOpen}
  <AddExpenseModal expense={modalEdit} preset={modalPreset} onClose={() => (modalOpen = false)} />
{/if}

{#if sync.needsPassword && sync.access === 'open'}
  <SetPassword />
{:else if !modalOpen && !showOnboard}
  <!-- One popup at a time: what's new, then interest, debts and allowance. -->
  {#if showUpdate}
    <UpdateLog onClose={closeUpdate} />
  {:else if interestNews.length}
    <InterestAlert debts={interestNews} />
  {:else if debtAlert.length}
    <DebtAlert debts={debtAlert} onClose={() => (debtAlert = [])} />
  {:else if askAllowance && !allowanceLater}
    <AllowancePrompt onLater={() => (allowanceLater = true)} />
  {/if}
{/if}

{#if showOnboard && !sync.needsPassword}
  <Modal title="Welcome to Ledgerly" onClose={finishOnboard}>
    <p class="muted" style="font-size:13.5px;margin:0 0 16px">
      A quick setup so your planner feels like yours. You can change everything later in Settings.
    </p>
    <div class="field">
      <label for="obn">Your name</label>
      <input id="obn" class="input" type="text" bind:value={obName} placeholder="e.g. Alex" />
    </div>
    <div class="row">
      <div class="field">
        <label for="obc">Currency</label>
        <select id="obc" class="select" bind:value={obCurrency}>
          {#each Object.values(CURRENCIES) as c}
            <option value={c.code}>{c.code} — {c.label}</option>
          {/each}
        </select>
      </div>
    </div>
    <div class="field">
      <label for="obp">Budget plan</label>
      <select id="obp" class="select" bind:value={obPeriod}>
        {#each Object.entries(PERIODS) as [id, p]}
          <option value={id}>{p.label}</option>
        {/each}
      </select>
    </div>
    <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:4px" onclick={finishOnboard} disabled={sync.busy}>
      {sync.busy ? 'Loading your data…' : 'Get started'}
    </button>
  </Modal>
{/if}
