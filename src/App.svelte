<script>
  import { onMount } from 'svelte';
  import { app, init, updateSettings } from './lib/store.svelte.js';
  import { sync, startSync } from './lib/sync.svelte.js';
  import SignInForm from './lib/components/SignInForm.svelte';
  import { applyTheme } from './lib/theme.svelte.js';
  import { CURRENCIES } from './lib/format.js';
  import Nav from './lib/components/Nav.svelte';
  import BgCanvas from './lib/components/BgCanvas.svelte';
  import Modal from './lib/components/Modal.svelte';
  import AddExpenseModal from './lib/components/AddExpenseModal.svelte';
  import Icon from './lib/components/Icon.svelte';
  import Dashboard from './lib/views/Dashboard.svelte';
  import Expenses from './lib/views/Expenses.svelte';
  import Analytics from './lib/views/Analytics.svelte';
  import Budget from './lib/views/Budget.svelte';
  import Insights from './lib/views/Insights.svelte';
  import Settings from './lib/views/Settings.svelte';

  let route = $state('');
  let modalOpen = $state(false);
  let modalEdit = $state(null);
  let showOnboard = $state(false);
  let ready = $state(false);

  // onboarding form
  let obName = $state('');
  let obCurrency = $state('PHP');
  let obIncome = $state('');
  let obSignIn = $state(false);

  // Setup is done once settings exist, including ones that arrive from another device.
  $effect(() => {
    if (app.settings.onboarded) showOnboard = false;
  });

  function parseHash() {
    const h = (location.hash || '').replace(/^#\/?/, '').trim();
    return h;
  }

  function openAdd(expense = null) {
    modalEdit = expense;
    modalOpen = true;
  }

  function finishOnboard() {
    if (!app.settings.onboarded) {
      updateSettings({
        name: obName.trim(),
        currency: obCurrency,
        monthlyIncome: Math.max(0, parseFloat(obIncome) || 0),
        onboarded: true
      });
    }
    showOnboard = false;
  }

  onMount(() => {
    applyTheme();
    route = parseHash();
    const onHash = () => (route = parseHash());
    window.addEventListener('hashchange', onHash);
    init().then(() => {
      ready = true;
      if (!app.settings.onboarded) showOnboard = true;
      startSync().catch((e) => console.warn('Sync unavailable', e));
    });
    return () => window.removeEventListener('hashchange', onHash);
  });
</script>

<BgCanvas />

{#if !ready}
  <div style="display:grid;place-items:center;height:100vh;color:var(--muted)">
    <div class="flex"><span class="brand-mark"><Icon name="wallet" size={18} /></span> Loading your planner…</div>
  </div>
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
        {:else if route === 'insights'}
          <Insights onAdd={openAdd} />
        {:else if route === 'settings'}
          <Settings />
        {:else}
          <Dashboard onAdd={openAdd} />
        {/if}
      {/key}
    </main>
  </div>
{/if}

{#if modalOpen}
  <AddExpenseModal expense={modalEdit} onClose={() => (modalOpen = false)} />
{/if}

{#if showOnboard}
  <Modal title="Welcome to Ledgerly" onClose={finishOnboard}>
    {#if obSignIn && !sync.email}
      <p class="muted" style="font-size:13.5px;margin:0 0 16px">Sign in to bring your data to this device.</p>
      <SignInForm />
      <button class="btn btn-ghost" style="width:100%;justify-content:center;margin-top:8px" onclick={() => (obSignIn = false)}>
        Back to new setup
      </button>
    {:else}
      <p class="muted" style="font-size:13.5px;margin:0 0 16px">
        {#if sync.email}
          Signed in as {sync.email}. Finish setting up below.
        {:else}
          A quick setup so your planner feels like yours. You can change everything later in Settings.
        {/if}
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
        <div class="field">
          <label for="obi">Monthly income</label>
          <input id="obi" class="input" type="number" min="0" step="0.01" bind:value={obIncome} placeholder="0.00" />
        </div>
      </div>
      <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:4px" onclick={finishOnboard} disabled={sync.busy}>
        {sync.busy ? 'Loading your data…' : 'Get started'}
      </button>
      {#if sync.enabled && !sync.email}
        <button class="btn btn-ghost" style="width:100%;justify-content:center;margin-top:8px" onclick={() => (obSignIn = true)}>
          Already using it on another device? Sign in
        </button>
      {/if}
    {/if}
  </Modal>
{/if}
