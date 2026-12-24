<script>
  import Icon from './Icon.svelte';
  import { toggleTheme, theme } from '../theme.svelte.js';
  import { app } from '../store.svelte.js';

  import logo from '../../assets/logo.png';

  let { route = '', onNavigate } = $props();

  // The planner is named after whoever is signed in (Settings → Profile).
  const owner = $derived(app.settings.name?.trim() ? `${app.settings.name.trim()}'s` : 'My');

  const items = [
    { id: '', label: 'Dashboard', icon: 'dashboard' },
    { id: 'expenses', label: 'Expenses', icon: 'list' },
    { id: 'analytics', label: 'Analytics', icon: 'chart' },
    { id: 'budget', label: 'Budget', icon: 'target' },
    { id: 'subscriptions', label: 'Subscriptions', short: 'Subs', icon: 'repeat' },
    { id: 'insights', label: 'Insights', icon: 'sparkles' },
    { id: 'settings', label: 'Settings', icon: 'settings' }
  ];

  function go(e, id) {
    e.preventDefault();
    onNavigate(id);
  }
</script>

<aside class="sidebar">
  <div class="brand">
    <img class="brand-logo" src={logo} alt="Logo" />
    <div class="brand-text">
      <div class="brand-name" title={owner}>{owner}</div>
      <div class="brand-sub">personal budget planner</div>
    </div>
  </div>

  <nav class="nav">
    {#each items as it}
      {#if it.id !== 'settings'}
        <a
          href="#/{it.id}"
          class="nav-item {route === it.id ? 'active' : ''}"
          onclick={(e) => go(e, it.id)}
        >
          <Icon name={it.icon} size={18} />
          {it.label}
        </a>
      {/if}
    {/each}
  </nav>

  <div class="sidebar-foot">
    <a
      href="#/settings"
      class="nav-item {route === 'settings' ? 'active' : ''}"
      onclick={(e) => go(e, 'settings')}
    >
      <Icon name="settings" size={18} />
      Settings
    </a>
    <button type="button" class="nav-item" style="background:none;font-family:inherit;width:100%" onclick={toggleTheme}>
      <Icon name={theme.value === 'dark' ? 'sun' : 'moon'} size={18} />
      {theme.value === 'dark' ? 'Light mode' : 'Dark mode'}
    </button>
  </div>
</aside>

<nav class="bottom-nav" aria-label="Primary">
  {#each items as it}
    <a
      href="#/{it.id}"
      class="{route === it.id ? 'active' : ''}"
      onclick={(e) => go(e, it.id)}
    >
      <Icon name={it.icon} size={21} />
      <span>{it.short || it.label}</span>
    </a>
  {/each}
  <button
    class="nav-action {theme.value === 'dark' ? 'active' : ''}"
    onclick={toggleTheme}
    aria-label="Toggle theme"
  >
    <Icon name={theme.value === 'dark' ? 'moon' : 'sun'} size={21} />
  </button>
</nav>
