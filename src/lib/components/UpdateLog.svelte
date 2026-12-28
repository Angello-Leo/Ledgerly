<script>
  import Modal from './Modal.svelte';
  import { CHANGELOG, VERSION } from '../changelog.js';

  let { onClose, all = false } = $props();
  const entries = $derived(all ? CHANGELOG : CHANGELOG.slice(0, 1));
</script>

<Modal title={all ? 'Update history' : `What's new in version ${VERSION}`} {onClose}>
  {#each entries as entry (entry.version)}
    <div style="margin-bottom:14px">
      <b>Version {entry.version}</b> <span class="muted" style="font-size:12.5px">· {entry.date}</span>
      <ul style="margin:8px 0 0;padding-left:20px;font-size:13.5px;line-height:1.7">
        {#each entry.changes as change}<li>{change}</li>{/each}
      </ul>
    </div>
  {/each}
  <button class="btn btn-primary" style="width:100%;justify-content:center" onclick={onClose}>Got it</button>
</Modal>
