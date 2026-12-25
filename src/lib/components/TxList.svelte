<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import Icon from './Icon.svelte';
  import { fmt } from '../format.js';
  import { cat } from '../categories.js';
  import { walletName } from '../wallets.js';
  import { shortDate } from '../date.js';
  import { deleteTransaction } from '../store.svelte.js';

  let { items = [], code = 'PHP', onEdit } = $props();

  // What to show for each kind of transaction.
  function look(t) {
    if (t.type === 'transfer') {
      return { label: `${walletName(t.wallet)} → ${walletName(t.toWallet)}`, color: '#64748b', meta: 'Transfer', sign: '' };
    }
    const c = cat(t.type === 'income' && t.category !== 'funds' ? 'income' : t.category);
    return { label: c.label, color: c.color, meta: `${c.label} · ${walletName(t.wallet)}`, sign: t.type === 'income' ? '+' : '−' };
  }

  const rows = $derived(items.map((t) => ({ t, v: look(t) })));

  function initial(label) {
    return (label || '?').trim().charAt(0).toUpperCase();
  }
</script>

<div>
  {#each rows as { t, v } (t.id)}
    <div class="tx">
      <div class="tx-icon" style="background:{v.color}22;color:{v.color}">{t.type === 'transfer' ? '⇄' : initial(v.label)}</div>
      <div class="tx-main">
        <div class="tx-title">{t.note || v.label}</div>
        <div class="tx-meta">{shortDate(t.date)} · {v.meta}</div>
      </div>
      <div class="tx-amt" style={t.type === 'income' ? 'color:var(--good)' : ''}>{v.sign}{fmt(t.amount, code)}</div>
      <button class="tx-del" title="Edit" onclick={() => onEdit?.(t)} aria-label="Edit">
        <Icon name="edit" size={15} />
      </button>
      <button class="tx-del" title="Delete" onclick={() => deleteTransaction(t.id)} aria-label="Delete">
        <Icon name="trash" size={15} />
      </button>
    </div>
  {:else}
    <div class="muted" style="padding:18px 4px;font-size:13.5px">Nothing here yet.</div>
  {/each}
</div>
