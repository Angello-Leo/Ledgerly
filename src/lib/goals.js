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

// ---- What a year of your allowance can realistically save ----
const PER_YEAR = { weekly: 52, monthly: 12 };

// Based only on what you get. The suggestion is 20%; any goal within your income is allowed.
export function projectGoal({ allowance, extra = 0, every }) {
  const periods = PER_YEAR[every];
  const income = (allowance + extra) * periods;
  const amount = Math.floor(income * 0.2);
  return { income, amount, max: Math.floor(income), periods };
}

// How much more allowance or other income per week or month a bigger goal needs.
export const shortfall = (goal, projection) => Math.max(0, Math.ceil((goal - projection.max) / projection.periods));

export const LEVELS = [
  { at: 0, icon: '🌰', name: 'Seed' },
  { at: 0.1, icon: '🌱', name: 'Sprout' },
  { at: 0.25, icon: '🌿', name: 'Sapling' },
  { at: 0.5, icon: '🌳', name: 'Tree' },
  { at: 0.75, icon: '🌸', name: 'Blooming tree' },
  { at: 1, icon: '🏆', name: 'Money tree' }
];

export function badges(p) {
  return [
    { icon: '🪙', name: 'First save', got: p.saved > 0 },
    { icon: '🔥', name: '3 in a row', got: p.best >= 3 },
    { icon: '⚡', name: '8 in a row', got: p.best >= 8 },
    { icon: '🥉', name: 'Quarter way', got: p.share >= 0.25 },
    { icon: '🥈', name: 'Halfway', got: p.share >= 0.5 },
    { icon: '🥇', name: 'Goal reached', got: p.share >= 1 }
  ];
}