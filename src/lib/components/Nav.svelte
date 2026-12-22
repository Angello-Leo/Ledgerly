<script>
  import Icon from './Icon.svelte';
  import ThemeToggle from './ThemeToggle.svelte';

  let { route = '', onNavigate } = $props();

  const items = [
    { id: '', label: 'Dashboard', icon: 'dashboard' },
    { id: 'expenses', label: 'Expenses', icon: 'list' },
    { id: 'analytics', label: 'Analytics', icon: 'chart' },
    { id: 'budget', label: 'Budget', icon: 'target' },
    { id: 'insights', label: 'Insights', icon: 'sparkles' }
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
      <div class="brand-name">Ledgerly</div>
      <div class="brand-sub">personal budget</div>
    </div>
  </div>

  <nav class="nav">
    {#each items as it}
      <a
        href="#/{it.id}"
        class="nav-item {route === it.id ? 'active' : ''}"
        onclick={(e) => go(e, it.id)}
      >
        <Icon name={it.icon} size={18} />
        {it.label}
      </a>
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
