// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
// Lightweight, dependency-free "ML" layer.
//
//  * forecastNextMonth  – seasonal trend forecast (Holt-Winters-lite) of next
//                         month's spending, with a confidence interval.
//  * categoryForecasts  – same model per category, for "where you'll overspend".
//  * detectAnomalies    – statistical outliers in spend (amount + category spikes).
//  * detectRecurring    – clusters of near-identical monthly charges.
//  * generateInsights   – turns all of the above into plain-English suggestions.
//
// Everything is explained honestly in the UI (method + confidence), and it
// degrades gracefully to a simple average when there isn't enough history.

import { allCategories, cat } from './categories.js';
import { parseMonth, addMonths, listMonths, monthKey } from './date.js';
import { sumExpenses, sumIncome, expensesIn, budgetProgress, totalBudget } from './analytics.js';
import { fmt } from './format.js';
import { periodOf, periodRange } from './period.js';

const DAY = 1000 * 60 * 60 * 24;

function mean(a) {
  return a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
}
function stdev(a) {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
}
function linreg(xs, ys) {
  const n = xs.length;
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  const slope = den ? num / den : 0;
  return { slope, intercept: my - slope * mx };
}

// Core forecaster over a single monthly series.
function forecastSeries(totals, keys) {
  const n = totals.length;
  if (n === 0) {
    return { predicted: 0, lower: 0, upper: 0, history: [], trendPct: 0, confidence: 0, method: 'none', seasonal: false };
  }
  if (n < 3) {
    const m = mean(totals);
    const sd = stdev(totals);
    return {
      predicted: m,
      lower: Math.max(0, m - sd),
      upper: m + sd,
      history: totals.map((t, i) => ({ i, total: t, fitted: t })),
      trendPct: 0,
      confidence: n === 2 ? 0.25 : 0.15,
      method: 'recent average',
      seasonal: false
    };
  }

  const { slope, intercept } = linreg(
    totals.map((_, i) => i),
    totals
  );
  const cm = keys.map((k) => parseMonth(k).m);
  const baseline = (i) => intercept + slope * i;

  // Seasonal indices by calendar month.
  const ratiosByCM = {};
  const countByCM = {};
  for (let i = 0; i < n; i++) {
    const b = baseline(i);
    if (b > 0) {
      (ratiosByCM[cm[i]] ||= []).push(totals[i] / b);
      countByCM[cm[i]] = (countByCM[cm[i]] || 0) + 1;
    }
  }
  const seasonal = {};
  for (let m = 1; m <= 12; m++) {
    const arr = ratiosByCM[m];
    seasonal[m] = arr && arr.length >= 2 ? mean(arr) : 1;
  }

  const nextCM = parseMonth(addMonths(keys[n - 1], 1)).m;
  const sf = seasonal[nextCM] || 1;
  const predicted = Math.max(0, baseline(n) * sf);

  const resids = [];
  for (let i = 0; i < n; i++) resids.push(totals[i] - baseline(i) * seasonal[cm[i]]);
  const sd = stdev(resids);
  const lower = Math.max(0, predicted - sd);
  const upper = predicted + sd;

  const lastBaseline = baseline(n - 1);
  const trendPct = lastBaseline ? slope / lastBaseline : slope > 0 ? 1 : -1;
  const cv = mean(totals) ? sd / mean(totals) : 1;
  let confidence = Math.min(0.95, 0.4 + 0.055 * n) * Math.max(0.3, Math.min(1, 1 - cv));
  confidence = Math.max(0.2, confidence);

  return {
    predicted,
    lower,
    upper,
    history: totals.map((t, i) => ({ i, total: t, fitted: baseline(i) * seasonal[cm[i]] })),
    trendPct,
    confidence,
    method: 'Holt-Winters (seasonal)',
    seasonal: true
  };
}

// The last `n` months, starting no earlier than the first recorded expense.
// Months before someone started tracking are unknown, not ₱0.
function trackedMonths(txs, n) {
  const keys = listMonths(n);
  const first = keys.findIndex((k) => sumExpenses(txs, k) > 0);
  return first < 0 ? [] : keys.slice(first);
}

export function forecastNextMonth(txs) {
  const keys = trackedMonths(txs, 18);
  const totals = keys.map((k) => sumExpenses(txs, k));
  const f = forecastSeries(totals, keys);
  return { ...f, nextKey: addMonths(monthKey(), 1) };
}

export function categoryForecasts(txs, topN = 6) {
  const keys = trackedMonths(txs, 12);
  const cats = {};
  for (const t of txs) {
    if (t.type === 'income' || t.type === 'transfer') continue;
    const k = monthKey(new Date(t.date));
    if (!cats[t.category]) cats[t.category] = Object.fromEntries(keys.map((kk) => [kk, 0]));
    cats[t.category][k] = (cats[t.category][k] || 0) + t.amount;
  }
  return Object.entries(cats)
    .map(([id, byKey]) => {
      const totals = keys.map((k) => byKey[k] || 0);
      const f = forecastSeries(totals, keys);
      const recent3 = totals.slice(-3).reduce((s, v) => s + v, 0);
      return { id, label: cat(id).label, color: cat(id).color, recent3, ...f };
    })
    .filter((r) => r.recent3 > 0 && r.predicted > 0)
    .sort((a, b) => b.predicted - a.predicted)
    .slice(0, topN);
}

export function detectAnomalies(txs, zThresh = 2.4) {
  const cutoff = Date.now() - 90 * DAY;
  const recent = txs.filter((t) => t.type !== 'income' && t.type !== 'transfer' && t.date >= cutoff);
  const amounts = recent.map((t) => t.amount);
  const m = mean(amounts);
  const sd = stdev(amounts);
  const out = [];
  for (const t of recent) {
    if (sd > 0) {
      const z = Math.abs((t.amount - m) / sd);
      if (z >= zThresh) {
        out.push({ tx: t, z, reason: `${z.toFixed(1)}× larger than your typical transaction` });
      }
    }
  }
  const keys = trackedMonths(txs, 6);
  for (const c of allCategories()) {
    const series = keys.map((k) => expensesIn(txs, k).filter((t) => t.category === c.id).reduce((s, t) => s + t.amount, 0));
    const last = series[series.length - 1];
    const prev = series.slice(0, -1);
    const pm = mean(prev);
    const psd = stdev(prev);
    if (pm > 0 && last > pm + Math.max(2 * psd, pm * 1.6) && last > 0) {
      out.push({ tx: null, category: c.id, z: pm ? (last - pm) / (psd || 1) : 99, reason: `${c.label} spiked this month` });
    }
  }
  return out.sort((a, b) => b.z - a.z).slice(0, 6);
}

export function detectRecurring(txs) {
  const cutoff = Date.now() - 200 * DAY;
  const groups = {};
  for (const t of txs) {
    if (t.type === 'income' || t.type === 'transfer') continue;
    if (t.date < cutoff) continue;
    const key = t.category + '|' + Math.round(t.amount);
    (groups[key] ||= []).push(t);
  }
  const out = [];
  for (const [key, arr] of Object.entries(groups)) {
    if (arr.length < 2) continue;
    const [category, amountStr] = key.split('|');
    const amount = Number(amountStr);
    const dates = arr.map((t) => t.date).sort((a, b) => a - b);
    const gaps = [];
    for (let i = 1; i < dates.length; i++) gaps.push((dates[i] - dates[i - 1]) / DAY);
    const avgGap = mean(gaps);
    if (avgGap >= 15 && avgGap <= 45) {
      const last = dates[dates.length - 1];
      out.push({ category, amount, note: arr[0].note, count: arr.length, nextDate: last + avgGap * DAY, avgGap });
    }
  }
  return out.sort((a, b) => b.amount - a.amount).slice(0, 6);
}

export function generateInsights(txs, forecast, budgets, settings) {
  const out = [];
  if (!txs.length) {
    return [
      {
        id: 'welcome',
        kind: 'info',
        title: 'Welcome to your planner',
        body: 'Add your first expense to see analytics and suggestions populate here.'
      }
    ];
  }

  const curKey = monthKey();
  const spent = sumExpenses(txs, curKey);
  const period = periodOf(settings);
  // Forecasts are monthly, so weekly amounts are converted to a monthly equivalent here.
  const income = settings.monthlyIncome * periodOf({ budgetPeriod: settings.allowanceEvery }).perMonth || sumIncome(txs, curKey);
  const budget = totalBudget(budgets) * period.perMonth;
  const code = settings.currency || 'PHP';

  const over = budgetProgress(txs, budgets, periodRange(settings.budgetPeriod)).filter((b) => b.over);
  for (const o of over.slice(0, 3)) {
    out.push({
      id: 'over-' + o.id,
      kind: 'warn',
      title: `Over budget: ${o.label}`,
      body: `You've spent ${fmt(o.spent, code)} of your ${fmt(o.budget, code)} ${o.label} budget this ${period.noun}.`
    });
  }

  if (forecast && forecast.predicted > 0) {
    if (budget > 0 && forecast.predicted > budget) {
      out.push({
        id: 'fc-budget',
        kind: 'warn',
        title: 'Next month may exceed your budget',
        body: `Projected spend ${fmt(forecast.predicted, code)} is ${fmt(forecast.predicted - budget, code)} over your ${fmt(budget, code)} total budget.`
      });
    } else if (budget > 0) {
      out.push({
        id: 'fc-ok',
        kind: 'good',
        title: 'On track for next month',
        body: `Projected spend ${fmt(forecast.predicted, code)} fits within your ${fmt(budget, code)} budget.`
      });
    } else {
      out.push({
        id: 'fc',
        kind: 'info',
        title: 'Next month projection',
        body: `Based on your history, you're projected to spend about ${fmt(forecast.predicted, code)} next month (±${fmt((forecast.upper - forecast.lower) / 2, code)}).`
      });
    }
  }

  if (income > 0) {
    const sr = (income - spent) / income;
    if (sr > 0.2)
      out.push({ id: 'save', kind: 'good', title: 'Healthy savings rate', body: `You're keeping about ${(sr * 100).toFixed(0)}% of your allowance this month.` });
    else if (sr < 0)
      out.push({ id: 'neg', kind: 'warn', title: 'Spending exceeds allowance', body: `You've spent ${fmt(-(income - spent), code)} more than your allowance this month.` });
  }

  const cf = categoryForecasts(txs, 6);
  for (const c of cf.filter((c) => c.trendPct > 0.12).slice(0, 2)) {
    out.push({
      id: 'rise-' + c.id,
      kind: 'tip',
      title: `${c.label} is trending up`,
      body: `Up ~${(c.trendPct * 100).toFixed(0)}% per month — consider a cap near ${fmt(c.predicted, code)}.`
    });
  }

  const rec = detectRecurring(txs);
  if (rec.length) {
    const total = rec.reduce((s, r) => s + r.amount, 0);
    out.push({
      id: 'rec',
      kind: 'tip',
      title: 'Recurring charges detected',
      body: `About ${fmt(total, code)}/mo across ${rec.length} recurring ${rec.length > 1 ? 'items' : 'item'} — a good place to optimize.`
    });
  }

  const an = detectAnomalies(txs);
  if (an.length) {
    const note = an[0].tx ? ' (' + (an[0].tx.note || cat(an[0].tx.category).label) + ')' : '';
    out.push({ id: 'anom', kind: 'warn', title: 'Unusual activity', body: an[0].reason + note + '.' });
  }

  if (budget === 0)
    out.push({
      id: 'nobudget',
      kind: 'tip',
      title: 'Set a budget to stay accountable',
      body: 'Add limits per category on the Budget tab to unlock overspend alerts.'
    });

  out.push({
    id: 'tip-track',
    kind: 'tip',
    title: 'Log daily for sharper forecasts',
    body: 'The more consistent your entries, the tighter the projection gets.'
  });

  const seen = new Set();
  const uniq = [];
  for (const i of out) {
    if (seen.has(i.id)) continue;
    seen.add(i.id);
    uniq.push(i);
  }
  return uniq.slice(0, 10);
}

export function analyze(txs, budgets, settings) {
  const forecast = forecastNextMonth(txs);
  return {
    forecast,
    categories: categoryForecasts(txs),
    anomalies: detectAnomalies(txs),
    recurring: detectRecurring(txs),
    insights: generateInsights(txs, forecast, budgets, settings)
  };
}
