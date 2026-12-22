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
    const [txs, budgetsMeta, settingsMeta] = await Promise.all([
      db.getAllTx(),
      db.getMeta('budgets'),
      db.getMeta('settings')
    ]);
    app.transactions = Array.isArray(txs) ? txs : [];
    app.budgets = (budgetsMeta && budgetsMeta.val) || {};
    if (settingsMeta && settingsMeta.val) {
      app.settings = { ...DEFAULT_SETTINGS, ...settingsMeta.val };
    }
  } catch (e) {
    console.error('Failed to load data', e);
  } finally {
    app.ready = true;
  }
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

// A few realistic transactions so the analytics & ML views aren't empty on first run.
export function sampleTransactions() {
  const now = new Date();
  const ym = (offset) => {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    return d;
  };
  const mk = (monthsAgo, day, category, amount, note, type = 'expense') => {
    const d = new Date(ym(monthsAgo).getFullYear(), ym(monthsAgo).getMonth(), day);
    return { type, category, amount, note, date: d.getTime() };
  };
  return [
    mk(3, 3, 'housing', 9500, 'Apartment rent'),
    mk(3, 6, 'bills', 2340, 'Meralco electricity'),
    mk(3, 9, 'groceries', 1820, 'SM Hypermarket'),
    mk(3, 14, 'food', 420, 'Lunch at CBTL'),
    mk(3, 18, 'transport', 380, 'Grab to Makati'),
    mk(3, 22, 'food', 690, 'Dinner, Bonifacio'),
    mk(3, 25, 'subscriptions', 549, 'Netflix + Spotify'),
    mk(3, 27, 'shopping', 1250, 'Uniqlo'),

    mk(2, 2, 'housing', 9500, 'Apartment rent'),
    mk(2, 5, 'bills', 2510, 'Meralco electricity'),
    mk(2, 8, 'groceries', 1990, 'SM Hypermarket'),
    mk(2, 12, 'food', 510, 'Lunch with team'),
    mk(2, 16, 'transport', 410, 'Grab to Makati'),
    mk(2, 19, 'entertainment', 880, 'Cinema + snacks'),
    mk(2, 24, 'food', 730, 'Dinner, BGC'),
    mk(2, 26, 'subscriptions', 549, 'Netflix + Spotify'),
    mk(2, 28, 'shopping', 980, 'Shoes'),

    mk(1, 2, 'housing', 9500, 'Apartment rent'),
    mk(1, 4, 'bills', 2680, 'Meralco electricity'),
    mk(1, 7, 'groceries', 2100, 'SM Hypermarket'),
    mk(1, 11, 'food', 460, 'Lunch at CBTL'),
    mk(1, 13, 'transport', 390, 'Grab to Makati'),
    mk(1, 17, 'food', 820, 'Dinner date'),
    mk(1, 21, 'entertainment', 920, 'Concert tickets'),
    mk(1, 25, 'subscriptions', 549, 'Netflix + Spotify'),
    mk(1, 28, 'shopping', 1450, 'Jacket'),

    mk(0, 2, 'housing', 9500, 'Apartment rent'),
    mk(0, 4, 'bills', 2720, 'Meralco electricity'),
    mk(0, 6, 'groceries', 1240, 'SM Hypermarket'),
    mk(0, 9, 'food', 380, 'Lunch'),
    mk(0, 11, 'transport', 360, 'Grab to Makati'),
    mk(0, 13, 'food', 540, 'Coffee + snack'),
    mk(0, 15, 'subscriptions', 549, 'Netflix + Spotify'),
    mk(0, 16, 'groceries', 880, 'Weekly groceries')
  ];
}
