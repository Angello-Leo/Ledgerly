<script>
  import Icon from './Icon.svelte';
  import { toggleTheme, theme } from '../theme.svelte.js';
  import { app } from '../store.svelte.js';

  import { hasUnread } from '../checkinState.js';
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
    { id: 'goals', label: 'Goals', icon: 'flag' },
    { id: 'debts', label: 'Debts', icon: 'debt' },
    { id: 'insights', label: 'Insights', icon: 'sparkles' },
    { id: 'settings', label: 'Settings', icon: 'settings' }
  ];

  // Phones show four main tabs. Everything else is under "More".
  const tabs = items.slice(0, 4);
  const extra = items.slice(4);
  let moreOpen = $state(false);
  const inMore = $derived(extra.some((it) => it.id === route));
  const unread = $derived(hasUnread());

  function go(e, id) {
    e.preventDefault();
    moreOpen = false;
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
          {#if it.id === 'goals' && unread}<span class="alert-dot" aria-label="New check-in">!</span>{/if}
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

<svelte:window onkeydown={(e) => e.key === 'Escape' && (moreOpen = false)} />

{#if moreOpen}
  <button type="button" class="more-shade" onclick={() => (moreOpen = false)} aria-label="Close menu"></button>
  <div class="more-menu" id="more-menu">
    {#each extra as it}
      <a href="#/{it.id}" class={{ active: route === it.id }} onclick={(e) => go(e, it.id)}>
        <Icon name={it.icon} size={20} />
        <span>{it.label}</span>
        {#if it.id === 'goals' && unread}<span class="alert-dot" aria-label="New check-in">!</span>{/if}
      </a>
    {/each}
    <button type="button" onclick={toggleTheme}>
      <Icon name={theme.value === 'dark' ? 'sun' : 'moon'} size={20} />
      <span>{theme.value === 'dark' ? 'Light mode' : 'Dark mode'}</span>
    </button>
  </div>
{/if}

<nav class="bottom-nav" aria-label="Primary">
  {#each tabs as it}
    <a href="#/{it.id}" class={{ active: route === it.id && !moreOpen }} onclick={(e) => go(e, it.id)}>
      <Icon name={it.icon} size={22} />
      <span>{it.id === '' ? 'Home' : it.label}</span>
    </a>
  {/each}
  <button
    type="button"
    class={['more-tab', { active: moreOpen || inMore }]}
    onclick={() => (moreOpen = !moreOpen)}
    aria-expanded={moreOpen}
    aria-controls="more-menu"
  >
    <Icon name="more" size={22} />
    <span>More</span>
    {#if unread}<span class="alert-dot corner" aria-label="New check-in in Goals">!</span>{/if}
  </button>
</nav>
