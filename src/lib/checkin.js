// The weekly or monthly check-in: what happened with your money, in plain and calm words.
import { PERIODS, periodRange, sumRange } from './period.js';
import { totalBudget, isBudgeted } from './analytics.js';
import { targetFor } from './goals.js';
import { cat } from './categories.js';
import { fmt } from './format.js';

export function checkIn({ transactions, budgets, settings }, now = new Date()) {
  const every = settings.goal?.every || settings.budgetPeriod || 'monthly';
  const noun = PERIODS[every].noun;
  const money = (v) => fmt(v, settings.currency || 'PHP');
  const current = periodRange(every, now);
  const last = periodRange(every, new Date(current.start - 1));
  const before = periodRange(every, new Date(last.start - 1));

  const spent = sumRange(transactions, last);
  const earned = sumRange(transactions, last, 'income');
  const spentNow = sumRange(transactions, current);

  // Budget limits follow the budget period, which can differ from the check-in period.
  const budgetRange = periodRange(settings.budgetPeriod, now);
  const budget = totalBudget(budgets);
  const used = sumRange(transactions.filter((t) => isBudgeted(budgets, t.category)), budgetRange);
  const over = budget > 0 && used > budget;

  const lines = [];
  // A different line each week or month, but the same one every time you reopen it.
  const pick = (...options) => options[(new Date(current.start).getMonth() + new Date(current.start).getDate()) % options.length];
  let mood = 'idle';

  if (spent === 0 && earned === 0) {
    lines.push(`Hmm... pretty quiet last ${noun}. Log stuff as you go and I'll have some tea to spill.`);
  } else {
    lines.push(`${pick('Okay, recap time.', 'Alright, pull up a chair.', 'So... I did some snooping.')} Last ${noun} you spent ${money(spent)}${earned > 0 ? ` out of ${money(earned)} that came in` : ''}.`);

    const earlier = sumRange(transactions, before);
    if (earlier > 0 && spent > earlier * 1.1) lines.push(`That's ${money(spent - earlier)} more than the ${noun} before. Your wallet noticed.`);
    else if (earlier > 0 && spent < earlier * 0.9) lines.push(`That's ${money(earlier - spent)} less than the ${noun} before. Ooh, smooth.`);

    const byCategory = {};
    for (const t of transactions) {
      if (t.type === 'expense' && t.date >= last.start && t.date <= last.end) byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
    }
    const top = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
    if (top) lines.push(`Top money muncher: ${cat(top[0]).label}, at ${money(top[1])}.`);

    const saved = earned - spent;
    const target = settings.goal ? targetFor(settings.goal, every) : 0;
    if (earned > 0 && saved < 0) {
      mood = 'worried';
      lines.push(`Oof. You spent ${money(-saved)} more than came in. No stress, we just slow the roll.`);
    } else if (target && earned > 0 && saved >= target) {
      mood = 'happy';
      lines.push(`And you kept ${money(saved)}. Target: smashed. ${pick('Look at you go.', 'Chef\'s kiss.', 'I am so proud, quietly.')}`);
    } else if (target && earned > 0) {
      lines.push(`You kept ${money(saved)}. Just shy of your ${money(target)} target. So close, we got this.`);
    } else if (saved > 0) {
      mood = 'happy';
      lines.push(`You kept ${money(saved)}. Stacking quietly, I like it.`);
    }
  }

  lines.push(`This ${noun} so far: ${money(spentNow)} out the door.`);
  if (over) {
    mood = 'worried';
    lines.push(`Psst. You're ${money(used - budget)} over budget. Maybe let the extras chill for a bit.`);
  }

  // A new key means there is something new to read: a new period, or going over budget.
  const key = `${every}:${current.start}${over ? `:over:${budgetRange.start}` : ''}`;
  return { key, mood, lines, noun };
}
