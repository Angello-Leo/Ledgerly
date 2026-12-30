// Goals opens to everyone at midnight on January 1, 2027, Philippine time.
export const GOALS_OPEN = Date.parse('2027-01-01T00:00:00+08:00');

export const launch = $state({ now: Date.now() });
export const goalsOpen = () => launch.now >= GOALS_OPEN;

// Tick every second until it opens, so the page unlocks by itself.
if (!goalsOpen()) {
  const timer = setInterval(() => {
    launch.now = Date.now();
    if (goalsOpen()) clearInterval(timer);
  }, 1000);
}
