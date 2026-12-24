// Weekly / monthly budget periods. Weeks start on Monday.
export const PERIODS = {
  weekly: { label: 'Weekly', noun: 'week', perMonth: 52 / 12 },
  monthly: { label: 'Monthly', noun: 'month', perMonth: 1 }
};

export const periodOf = (settings) => PERIODS[settings.budgetPeriod] || PERIODS.monthly;

export function periodRange(period, now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth();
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
