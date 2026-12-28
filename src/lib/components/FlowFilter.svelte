<script>
  let { value = $bindable('all') } = $props();
  const options = { all: 'All', in: 'Money in', out: 'Money out' };
</script>

<div class="seg" role="group" aria-label="Show money in or out">
  {#each Object.entries(options) as [id, label]}
    <button type="button" class={value === id ? 'on' : ''} aria-pressed={value === id} onclick={() => (value = id)}>{label}</button>
  {/each}
</div>
