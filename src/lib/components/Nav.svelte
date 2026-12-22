<script>
  import Icon from './Icon.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import { toggleTheme, theme } from '../theme.svelte.js';

  let { route = '', onNavigate } = $props();

  const items = [
    { id: '', label: 'Dashboard', icon: 'dashboard' },
    { id: 'expenses', label: 'Expenses', icon: 'list' },
    { id: 'analytics', label: 'Analytics', icon: 'chart' },
    { id: 'budget', label: 'Budget', icon: 'target' },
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
    <div class="brand-mark"><Icon name="wallet" size={19} /></div>
    <div>
      <div class="brand-name">Jovel Angella's</div>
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
    <div class="flex" style="padding:4px 6px">
      <ThemeToggle />
      <span class="muted" style="font-size:12px">Theme</span>
    </div>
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
      <span>{it.label}</span>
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
