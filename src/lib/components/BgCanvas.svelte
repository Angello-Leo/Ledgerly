<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  // Fixed background layers: a subtle grid that drifts with the pointer,
  // plus a soft brand-colored spotlight that follows the pointer.
  // Fully decorative, pointer-events none, disabled on touch / reduced motion.
  import { onMount } from 'svelte';

  onMount(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (coarse || reduced) return; // static grid, no animation loop

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.25;
    let curX = targetX;
    let curY = targetY;
    let raf = 0;

    const onMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
    };

    const tick = () => {
      curX += (targetX - curX) * 0.085;
      curY += (targetY - curY) * 0.085;
      const el = document.documentElement;
      el.style.setProperty('--mx', `${curX}px`);
      el.style.setProperty('--my', `${curY}px`);
      el.style.setProperty('--gx', `${((curX - window.innerWidth / 2) / window.innerWidth) * 26}px`);
      el.style.setProperty('--gy', `${((curY - window.innerHeight / 2) / window.innerHeight) * 22}px`);
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  });
</script>

<div class="bg-grid" aria-hidden="true"></div>
<div class="bg-spot" aria-hidden="true"></div>
