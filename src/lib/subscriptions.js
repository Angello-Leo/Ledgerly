// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
// Subscriptions: each due payment is added as a normal expense, automatically.
import { app, addTransaction, updateSettings } from './store.svelte.js';
import * as db from './db.js';

export const FREQUENCIES = { weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' };
export const UNITS = { day: 'Day', week: 'Week', month: 'Month', year: 'Year' };

const PRESET_UNITS = { weekly: 'week', monthly: 'month', yearly: 'year' };
const PER_MONTH = { day: 365 / 12, week: 52 / 12, month: 1, year: 1 / 12 };

// How far apart payments are, e.g. { unit: 'week', every: 2 }.
const stepOf = (sub) =>
  sub.frequency === 'custom'
    ? { unit: sub.unit, every: Math.max(1, Math.floor(sub.interval) || 1) }
    : { unit: PRESET_UNITS[sub.frequency], every: 1 };

export function frequencyLabel(sub) {
  if (sub.frequency !== 'custom') return FREQUENCIES[sub.frequency];
  const { unit, every } = stepOf(sub);
  return every === 1 ? `Every ${unit}` : `Every ${every} ${unit}s`;
}

export function monthlyAmount(sub) {
  const { unit, every } = stepOf(sub);
  return (sub.amount * PER_MONTH[unit]) / every;
}

export const isoDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// The n-th payment date. The 31st becomes the last day in shorter months.
function occurrence(sub, n) {
  const [y, m, d] = sub.start.split('-').map(Number);
  const { unit, every } = stepOf(sub);
  if (unit === 'day' || unit === 'week') return new Date(y, m - 1, d + (unit === 'week' ? 7 : 1) * every * n, 12);
  const months = m - 1 + (unit === 'year' ? 12 : 1) * every * n;
  const lastDay = new Date(y, months + 1, 0).getDate();
  return new Date(y, months, Math.min(d, lastDay), 12);
}

export function nextPayment(sub) {
  for (let n = 0; ; n++) {
    const date = occurrence(sub, n);
    if (!sub.last || isoDate(date) > sub.last) return date;
  }
}

let running = false;

export async function chargeDueSubscriptions() {
  if (running) return;
  running = true;
  try {
    const today = isoDate();
    const known = new Set((await db.getAllTx()).map((t) => t.id));
    const charged = {};
    for (const sub of app.settings.subscriptions || []) {
      if (!sub.active) continue;
      for (let n = 0; ; n++) {
        const date = occurrence(sub, n);
        const day = isoDate(date);
        if (day > today) break;
        if (sub.last && day <= sub.last) continue;
        const id = `sub-${sub.id}-${day}`; // same id on every device, so no double charges
        if (!known.has(id)) {
          await addTransaction({
            id,
            type: 'expense',
            amount: sub.amount,
            category: 'subscriptions',
            wallet: sub.wallet,
            note: sub.name,
            date: date.getTime(),
            updatedAt: date.getTime() // so your own edits and deletes always win
          });
        }
        charged[sub.id] = day;
      }
    }
    if (Object.keys(charged).length) {
      await updateSettings({
        subscriptions: app.settings.subscriptions.map((s) => (charged[s.id] ? { ...s, last: charged[s.id] } : s))
      });
    }
  } finally {
    running = false;
  }
}