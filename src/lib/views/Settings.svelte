<script>
  import { app, updateSettings, resetAll, setPeriod } from '../store.svelte.js';
  import { sync, clearAccount } from '../sync.svelte.js';
  import UpdateLog from '../components/UpdateLog.svelte';
  import { VERSION } from '../changelog.js';
  import SyncCard from '../components/SyncCard.svelte';
  import Icon from '../components/Icon.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { CURRENCIES } from '../format.js';
  import { PERIODS, periodOf } from '../period.js';
  import { SEASONS, season, setSeason } from '../season.svelte.js';

  let showLog = $state(false);
  let name = $derived(app.settings.name);

  function saveName(e) {
    updateSettings({ name: e.target.value });
  }
  function setCurrency(e) {
    updateSettings({ currency: e.target.value });
  }
  function exportData() {
    const data = {
      exportedAt: new Date().toISOString(),
      settings: app.settings,
      budgets: app.budgets,
      transactions: app.transactions
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'budget-planner-export.json';
    a.click();
    URL.revokeObjectURL(url);
  }
  function clearAll() {
    if (sync.enabled) {
      if (confirm('Delete all transactions, budgets and settings from your account? They will be removed from every device. This cannot be undone.')) clearAccount();
    } else if (confirm('Delete all transactions, budgets and settings on this device? This cannot be undone.')) {
      resetAll();
    }
  }
</script>

<div class="topbar">
  <div>
    <h1>Settings</h1>
    <div class="sub">Personalize your planner</div>
  </div>
</div>

{#if sync.enabled}
  <div style="margin-bottom:16px"><SyncCard /></div>
{/if}

<div class="grid cols-2">
  <div class="card card-pad">
    <div class="card-title">Profile</div>
    <div class="hr"></div>
    <div class="field">
      <label for="nm">Your name</label>
      <input id="nm" class="input" type="text" value={name} oninput={saveName} placeholder="e.g. Alex" />
    </div>
    <div class="field">
      <label for="cur">Display currency</label>
      <select id="cur" class="select" value={app.settings.currency} onchange={setCurrency}>
        {#each Object.values(CURRENCIES) as c}
          <option value={c.code}>{c.code} — {c.label} ({c.symbol})</option>
        {/each}
      </select>
    </div>
    <div class="field" style="margin-bottom:0">
      <label for="per">Budget plan</label>
      <select id="per" class="select" value={app.settings.budgetPeriod} onchange={(e) => setPeriod(e.target.value)}>
        {#each Object.entries(PERIODS) as [id, p]}
          <option value={id}>{p.label}</option>
        {/each}
      </select>
    </div>
  </div>

  <div class="card card-pad">
    <div class="card-title">Appearance</div>
    <div class="hr"></div>
    <div class="flex between">
      <div>
        <div style="font-weight:600;font-size:14px">Theme</div>
        <div class="muted" style="font-size:12.5px">Light or dark, remembered on this device</div>
      </div>
      <div class="flex" style="gap:8px">
        <span class="muted" style="font-size:13px">Light</span>
        <ThemeToggle size={20} />
        <span class="muted" style="font-size:13px">Dark</span>
      </div>
    </div>

    <div class="field" style="margin-top:14px;margin-bottom:0">
      <label for="ssn">Seasonal theme</label>
      <select id="ssn" class="select" value={season.choice} onchange={(e) => setSeason(e.target.value)}>
        <option value="auto">Automatic (follows the month)</option>
        <option value="off">Off</option>
        {#each Object.entries(SEASONS) as [id, s]}
          <option value={id}>{s.label}</option>
        {/each}
      </select>
    </div>

    <label class="flex" style="gap:8px;margin-top:14px;font-size:13.5px">
      <input type="checkbox" checked={!app.settings.allowanceMuted} onchange={(e) => updateSettings({ allowanceMuted: !e.target.checked })} />
      <span>Ask me about my allowance</span>
    </label>

    <div class="card-title" style="margin-top:18px">Data</div>
    <div class="hr"></div>
    <div class="flex between wrap" style="gap:10px">
      <div>
        <div style="font-weight:600;font-size:13.5px">{app.transactions.length} transactions</div>
        <div class="muted" style="font-size:12px">{sync.enabled ? 'synced to your account' : 'stored locally on this device'}</div>
      </div>
      <div class="flex" style="gap:8px">
        <button class="btn btn-sm" onclick={exportData}><Icon name="download" size={15} /> Export</button>
      </div>
    </div>
    <button class="btn btn-sm" style="margin-top:14px;color:var(--bad);border-color:var(--bad)" onclick={clearAll}>
      <Icon name="trash" size={15} /> Clear all data
    </button>
  </div>
</div>

<div class="card card-pad mt">
  <div class="card-title">About this app</div>
  <div class="muted" style="font-size:13px;margin-top:8px;line-height:1.6">
    A personal budget planner built with Svelte. Your data is saved in this browser (IndexedDB), with a copy in this
    project's online database so your devices match. Other people who use this site can't see it.
    The <b>Insights</b> tab runs a small forecasting model (Holt-Winters-style seasonal regression) plus anomaly and
    recurring-charge detection, fully on-device.
  </div>
</div>

<div class="card card-pad mt flex between">
  <span>Ledgerly version {VERSION}</span>
  <button class="btn btn-sm" onclick={() => (showLog = true)}>Update history</button>
</div>

{#if showLog}
  <UpdateLog all onClose={() => (showLog = false)} />
{/if}
