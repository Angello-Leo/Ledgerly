<script>
  import { SHEET, SIZE, DURATIONS, TAGS } from '../avatarSprite.js';

  // Raise to slow him down, lower to speed him up.
  const SLOW = 2;

  let { mood = 'idle', scale = 2 } = $props();
  let frame = $state(0);

  $effect(() => {
    const [first, last] = TAGS[mood];
    // Becoming worried plays the change once, then loops.
    let i = mood === 'worried' ? TAGS.toWorried[0] : first;
    frame = i;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frame = first;
      return;
    }
    let timer;
    const next = () => {
      i = i >= last ? first : i + 1;
      frame = i;
      timer = setTimeout(next, DURATIONS[i] * SLOW);
    };
    timer = setTimeout(next, DURATIONS[i] * SLOW);
    return () => clearTimeout(timer);
  });
</script>

<div
  role="img"
  aria-label="Your check-in buddy looks {mood === 'idle' ? 'calm' : mood}"
  style="width:{SIZE.width * scale}px;height:{SIZE.height * scale}px;margin:0 auto;image-rendering:pixelated;background:url({SHEET}) {-frame * SIZE.width * scale}px 0 / {DURATIONS.length * SIZE.width * scale}px 100% no-repeat"
></div>
