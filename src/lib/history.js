// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
// Money in, spent and saved for the last few weeks or months.
import { periodRange, sumRange } from './period.js';
import { shortDate } from './date.js';

export function history(txs, period, count = period === 'yearly' ? 3 : 6, end = new Date()) {
  const now = end;
  return Array.from({ length: count }, (_, i) => {
    const back = count - 1 - i;
    const day =
      period === 'weekly'
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7 * back)
        : period === 'yearly'
          ? new Date(now.getFullYear() - back, 0, 1)
          : new Date(now.getFullYear(), now.getMonth() - back, 1);
    const range = periodRange(period, day);
    const moneyIn = sumRange(txs, range, 'income');
    const spent = sumRange(txs, range);
    return {
      range,
      label:
        period === 'weekly'
          ? shortDate(range.start)
          : period === 'yearly'
            ? String(day.getFullYear())
            : day.toLocaleString('en-US', { month: 'short' }),
      moneyIn,
      spent,
      // Saved can only be worked out when money in was recorded.
      saved: moneyIn > 0 ? moneyIn - spent : 0
    };
  });
}
