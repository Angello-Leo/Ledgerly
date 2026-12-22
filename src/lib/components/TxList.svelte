<script>
  import Icon from './Icon.svelte';
  import { fmt } from '../format.js';
  import { cat } from '../categories.js';
  import { shortDate } from '../date.js';
  import { deleteTransaction } from '../store.svelte.js';

  let { items = [], currency = 'PHP', onEdit } = $props();

  function initial(label) {
    return (label || '?').trim().charAt(0).toUpperCase();
  }
</script>

<div>
  {#each items as t (t.id)}
    <div class="tx">
      <div class="tx-icon" style="background:{cat(t.category).color}22;color:{cat(t.category).color}">
        {initial(cat(t.category).label)}
      </div>
      <div class="tx-main">
        <div class="tx-title">{t.note || cat(t.category).label}</div>
        <div class="tx-meta">{shortDate(t.date)} · {cat(t.category).label}{t.type === 'income' ? ' · income' : ''}</div>
      </div>
      <div class="tx-amt" style={t.type === 'income' ? 'color:var(--good)' : ''}>
        {t.type === 'income' ? '+' : '−'}{fmt(t.amount, currency)}
      </div>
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
