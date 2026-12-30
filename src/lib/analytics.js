// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
import { allCategories, cat } from './categories.js';
import {
  monthKey,
  rangeForMonth,
  daysInMonth,
  listMonths,
  parseMonth,
  weekday
} from './date.js';

export function isExpense(t) {
  return t.type !== 'income' && t.type !== 'transfer';
}
export function isIncome(t) {
  return t.type === 'income';
}

export function inMonth(t, key) {
  const { start, end } = rangeForMonth(key);
  return t.date >= start && t.date <= end;
}

export function expensesIn(txs, key) {
  return txs.filter((t) => isExpense(t) && inMonth(t, key));
}
export function incomeIn(txs, key) {
  return txs.filter((t) => isIncome(t) && inMonth(t, key));
}

export function sumExpenses(txs, key) {
  return expensesIn(txs, key).reduce((s, t) => s + t.amount, 0);
}
export function sumIncome(txs, key) {
  return incomeIn(txs, key).reduce((s, t) => s + t.amount, 0);
}

export function monthlyExpenseTotals(txs, n = 12) {
  return listMonths(n).map((k) => ({ key: k, total: sumExpenses(txs, k) }));
}
export function monthlyIncomeTotals(txs, n = 12) {
  return listMonths(n).map((k) => ({ key: k, total: sumIncome(txs, k) }));
}

export function categoryBreakdown(txs, key) {
  const exp = expensesIn(txs, key);
  const total = exp.reduce((s, t) => s + t.amount, 0);
  const byCat = {};
  for (const t of exp) byCat[t.category] = (byCat[t.category] || 0) + t.amount;
  const rows = Object.entries(byCat)
    .map(([id, value]) => ({ ...cat(id), value, pct: total ? value / total : 0 }))
    .sort((a, b) => b.value - a.value);
  return { total, rows };
}

export function dailySeries(txs, key) {
  const days = daysInMonth(key);
  const out = new Array(days).fill(0);
  for (const t of expensesIn(txs, key)) {
    const d = new Date(t.date).getDate();
    if (d >= 1 && d <= days) out[d - 1] += t.amount;
  }
  return out;
}

export function weekdayAvg(txs) {
  const buckets = Array.from({ length: 7 }, () => ({ sum: 0, n: 0 }));
  const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 120;
  for (const t of txs) {
    if (!isExpense(t) || t.date < cutoff) continue;
    const wd = weekday(t.date);
    buckets[wd].sum += t.amount;
    buckets[wd].n += 1;
  }
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return buckets.map((b, i) => ({ day: names[i], avg: b.n ? b.sum / b.n : 0 }));
}

export function topMerchants(txs, key, n = 5) {
  const byNote = {};
  for (const t of expensesIn(txs, key)) {
    const k = t.note || '(no note)';
    byNote[k] = (byNote[k] || 0) + t.amount;
  }
  return Object.entries(byNote)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, n);
}

// Subscriptions are handled on their own page, so they have no budget limit.
export const isBudgeted = (budgets, id) => id !== 'subscriptions' && budgets[id] > 0;

export function budgetProgress(txs, budgets, range) {
  return allCategories().filter((c) => c.id !== 'subscriptions').map((c) => {
    const spent = txs
      .filter((t) => isExpense(t) && t.date >= range.start && t.date <= range.end && t.category === c.id)
      .reduce((s, t) => s + t.amount, 0);
    const budget = budgets[c.id] || 0;
    return {
      ...c,
      spent,
      budget,
      pct: budget ? spent / budget : 0,
      over: budget > 0 && spent > budget,
      remaining: Math.max(0, budget - spent)
    };
  }).sort((a, b) => b.spent - a.spent);
}

export function totalBudget(budgets) {
  return Object.entries(budgets).reduce((s, [id, v]) => s + (id === 'subscriptions' ? 0 : v || 0), 0);
}
