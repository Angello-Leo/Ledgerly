// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
// Weekly / monthly budget periods. Weeks start on Monday.
export const PERIODS = {
  weekly: { label: 'Weekly', noun: 'week', perMonth: 52 / 12 },
  monthly: { label: 'Monthly', noun: 'month', perMonth: 1 }
};

// Analytics and Insights can also look at a whole year (budgets stay weekly or monthly).
export const VIEWS = { ...PERIODS, yearly: { label: 'Yearly', noun: 'year' } };

// Turns a weekly amount into a monthly one, or the other way around (whole numbers).
export const convertAmount = (amount, from, to) =>
  from === to ? amount || 0 : Math.round(((amount || 0) * PERIODS[from].perMonth) / PERIODS[to].perMonth);

export const periodOf = (settings) => PERIODS[settings.budgetPeriod] || PERIODS.monthly;

export function periodRange(period, now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth();
  if (period === 'yearly') {
    return { start: new Date(y, 0, 1).getTime(), end: new Date(y, 11, 31, 23, 59, 59, 999).getTime() };
  }
  if (period === 'weekly') {
    const monday = now.getDate() - ((now.getDay() + 6) % 7);
    return {
      start: new Date(y, m, monday).getTime(),
      end: new Date(y, m, monday + 6, 23, 59, 59, 999).getTime()
    };
  }
  return { start: new Date(y, m, 1).getTime(), end: new Date(y, m + 1, 0, 23, 59, 59, 999).getTime() };
}

export function sumRange(txs, range, type = 'expense') {
  return txs
    .filter((t) => (type === 'income' ? t.type === 'income' : t.type !== 'income' && t.type !== 'transfer'))
    .filter((t) => t.date >= range.start && t.date <= range.end)
    .reduce((s, t) => s + t.amount, 0);
}

// A name for the current allowance week (its Monday) or month, e.g. "w-2026-12-21" or "2026-12".
export function allowanceKey(every, now = new Date()) {
  const d = new Date(periodRange(every, now).start);
  const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  return every === 'weekly' ? `w-${month}-${String(d.getDate()).padStart(2, '0')}` : month;
}