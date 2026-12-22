// Reactive app store (Svelte 5 runes module). Single source of truth.
import * as db from './db.js';

const DEFAULT_SETTINGS = {
  name: '',
  currency: 'PHP',
  monthlyIncome: 0,
  monthStartDay: 1,
  onboarded: false
};

export const app = $state({
  ready: false,
  transactions: [],
  budgets: {},
  settings: { ...DEFAULT_SETTINGS }
});

export async function init() {
  try {
    const [txs, budgetsMeta, settingsMeta, purgedMeta] = await Promise.all([
      db.getAllTx(),
      db.getMeta('budgets'),
      db.getMeta('settings'),
      db.getMeta('sampleDataPurged')
    ]);
    app.transactions = Array.isArray(txs) ? txs : [];
    app.budgets = (budgetsMeta && budgetsMeta.val) || {};
    if (settingsMeta && settingsMeta.val) {
      app.settings = { ...DEFAULT_SETTINGS, ...settingsMeta.val };
    }
    if (!purgedMeta) await purgeSampleData();
  } catch (e) {
    console.error('Failed to load data', e);
  } finally {
    app.ready = true;
  }
}

// One-time cleanup for browsers that loaded the old demo data. Those rows were
// inserted in a single burst and dated exactly at midnight. Entries made in the
// app are saved one at a time and dated at noon, so they never match.
async function purgeSampleData() {
  const rows = app.transactions;
  const sample = rows.filter(
    (t) =>
      new Date(t.date).setHours(0, 0, 0, 0) === t.date &&
      rows.some((o) => o !== t && Math.abs(o.createdAt - t.createdAt) < 1000)
  );
  for (const t of sample) await deleteTransaction(t.id);
  await db.setMeta('sampleDataPurged', true);
}

export async function addTransaction(t) {
  const rec = {
    id: t.id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())),
    type: t.type || 'expense',
    amount: Math.abs(Number(t.amount) || 0),
    category: t.category || 'other',
    note: (t.note || '').trim(),
    date: Number(t.date || Date.now()),
    createdAt: Date.now()
  };
  app.transactions.push(rec);
  await db.putTx(rec);
  return rec;
}

export async function updateTransaction(id, patch) {
  const i = app.transactions.findIndex((x) => x.id === id);
  if (i < 0) return;
  app.transactions[i] = {
    ...app.transactions[i],
    ...patch,
    amount: patch.amount != null ? Math.abs(Number(patch.amount) || 0) : app.transactions[i].amount
  };
  await db.putTx(app.transactions[i]);
}

export async function deleteTransaction(id) {
  app.transactions = app.transactions.filter((x) => x.id !== id);
  await db.deleteTx(id);
}

export function setBudget(category, amount) {
  app.budgets[category] = Math.max(0, Number(amount) || 0);
  db.setMeta('budgets', app.budgets);
}

export function updateSettings(patch) {
  app.settings = { ...app.settings, ...patch };
  db.setMeta('settings', app.settings);
}

export function setCurrency(code) {
  updateSettings({ currency: code });
}

export async function resetAll() {
  await db.clearAll();
  app.transactions = [];
  app.budgets = {};
  app.settings = { ...DEFAULT_SETTINGS };
  db.setMeta('budgets', app.budgets);
  db.setMeta('settings', app.settings);
}
