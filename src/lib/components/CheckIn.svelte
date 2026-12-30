<script>
  import { untrack } from 'svelte';
  import Avatar from './Avatar.svelte';
  import Speech from './Speech.svelte';
  import { currentCheckIn, hasUnread, markRead } from '../checkinState.js';

  const note = $derived(currentCheckIn());
  const unread = $derived(hasUnread());
  // Already read ones stay open; a new one waits for a tap.
  let open = $state(untrack(() => !hasUnread()));
  $effect(() => {
    if (unread) open = false;
  });

  function read() {
    open = true;
    markRead(note.key);
  }
</script>

<div class="card card-pad checkin">
  <Avatar mood={open ? note.mood : 'idle'} />
  {#if open}
    <Speech lines={note.lines} mood={note.mood} />
  {:else}
    <div class="speech talk">
      <p>*floats in*  Yo. Got a minute? I peeked at your {note.noun}...</p>
      <button class="btn btn-primary" onclick={read}>Hear him out</button>
    </div>
  {/if}
</div>
