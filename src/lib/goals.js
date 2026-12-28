// A one-year savings goal, split into weekly or monthly targets.
import { periodRange, sumRange } from './period.js';

const PARTS = { weekly: 52, monthly: 12 };

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const targetFor = (goal, every) => Math.ceil(goal.amount / PARTS[every]);

// Saved in a period means money in minus money spent. Transfers and lending don't count.
const savedIn = (txs, range) => sumRange(txs, range, 'income') - sumRange(txs, range);

export function goalProgress(goal, txs, now = new Date()) {
  const [y, m, d] = goal.start.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  const end = new Date(y + 1, m - 1, d - 1, 23, 59, 59, 999);
  const last = now < end ? now : end;

  // Every week or month from the start of the goal up to now.
  const periods = [];
  let day = start;
  while (day <= last) {
    const range = periodRange(goal.every, day);
    const clipped = { start: Math.max(range.start, start.getTime()), end: Math.min(range.end, end.getTime()) };
    periods.push({ saved: savedIn(txs, clipped), over: range.end < now.getTime() });
    day = new Date(range.end + 1);
  }

  const target = targetFor(goal, goal.every);
  // The streak counts periods in a row that reached the target. The one still running
  // adds to it once reached, but doesn't break it before it is over.
  let streak = 0;
  let best = 0;
  for (const p of periods) {
    if (p.saved >= target) streak++;
    else if (p.over) streak = 0;
    best = Math.max(best, streak);
  }

  const saved = (goal.already || 0) + savedIn(txs, { start: start.getTime(), end: end.getTime() });
  return {
    target,
    streak,
    best,
    saved,
    share: Math.max(0, Math.min(1, saved / goal.amount)),
    thisPeriod: periods.at(-1)?.saved || 0,
    end: end.getTime(),
    finished: now > end
  };
}
