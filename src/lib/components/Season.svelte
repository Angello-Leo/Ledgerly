<!-- © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited. -->
<script>
  import { currentSeason } from '../season.svelte.js';

  const active = $derived(currentSeason());
  const particles = $derived(
    active
      ? Array.from({ length: active.count }, (_, i) => ({
          icon: active.icons[i % active.icons.length],
          left: Math.random() * 100,
          size: 12 + Math.random() * 12,
          time: active.motion === 'rain' ? 0.8 + Math.random() * 0.7 : 9 + Math.random() * 12,
          delay: Math.random() * 20
        }))
      : []
  );
</script>

{#if active}
  <div class="season-tint" style="--tint:{active.tint}" aria-hidden="true"></div>
  <div class="season {active.motion}" aria-hidden="true">
    {#each particles as p}
      <span style="left:{p.left}%;font-size:{p.size}px;animation-duration:{p.time}s;animation-delay:-{p.delay}s">{p.icon}</span>
    {/each}
  </div>
{/if}

<style>
  .season-tint,
  .season {
    position: fixed;
    inset: 0;
    pointer-events: none; /* never blocks clicks */
    overflow: hidden;
  }
  .season-tint {
    z-index: 0;
    background:
      radial-gradient(900px 500px at 100% 0%, color-mix(in srgb, var(--tint) 28%, transparent), transparent 70%),
      radial-gradient(900px 600px at 0% 100%, color-mix(in srgb, var(--tint) 20%, transparent), transparent 70%);
  }
  .season {
    z-index: 30;
    opacity: 0.6;
  }
  span {
    position: absolute;
    top: -40px;
    line-height: 1;
    color: #7dbbe8;
    animation: fall linear infinite;
  }
  .rise span {
    animation-name: rise;
  }
  .rain span {
    width: 1.5px;
    height: 22px;
    background: linear-gradient(transparent, #60a5fa);
  }
  @keyframes fall {
    from {
      transform: translate(0, 0) rotate(0);
    }
    50% {
      transform: translate(30px, 55vh) rotate(180deg);
    }
    to {
      transform: translate(0, 110vh) rotate(360deg);
    }
  }
  .rain span {
    animation-name: drop;
  }
  @keyframes drop {
    to {
      transform: translateY(110vh);
    }
  }
  @keyframes rise {
    from {
      transform: translate(0, 110vh);
    }
    50% {
      transform: translate(-25px, 55vh);
    }
    to {
      transform: translate(0, -20px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .season {
      display: none;
    }
  }
</style>
