// Reactive app store (Svelte 5 runes module). Single source of truth.
import * as db from './db.js';
import { PERIODS, periodOf, convertAmount } from './period.js';

const DEFAULT_SETTINGS = {
  name: '',
  currency: 'PHP',
  monthlyIncome: 0,
  monthStartDay: 1,
  budgetPeriod: 'monthly',
  customCategories: [],
  customWallets: [],
  walletStart: {},
  allowanceConfirmed: '',
  allowanceWallet: '',
  allowanceEvery: 'monthly',
  allowanceNone: '',
  allowanceMuted: false,
  budgetSwitch: null,
  subscriptions: [],
  debts: [],
  goal: null,
  plans: [],
  shortcuts: [],
  hiddenQuick: [],
  extraIncome: 0,
  checkinSeen: [],
  onboarded: false
};

export const app = $state({
  ready: false,
  transactions: [],
  budgets: {},
  settings: { ...DEFAULT_SETTINGS }
});

// Cross-device sync registers here to hear about local edits, which keeps network code out
// of the store.
let changed = () => {};
export function onLocalChange(fn) {
  changed = fn;
}

// An edit has to count as newer than the version it was made from, even if this device's
// clock is behind the device that wrote that version.
export const stampAfter = (previous) => Math.max(Date.now(), (previous || 0) + 1);

export async function init() {
  try {
    await load();
    if (!(await db.getMeta('sampleDataPurged'))) await purgeSampleData();
  } catch (e) {
    console.error('Failed to load data', e);
  } finally {
    app.ready = true;
  }
}

// (Re)read everything from IndexedDB. Deleted rows stay stored until your other devices
// have heard about them, but are never shown.
export async function load() {
  const [txs, budgetsMeta, settingsMeta] = await Promise.all([
    db.getAllTx(),
    db.getMeta('budgets'),
    db.getMeta('settings')
  ]);
  app.transactions = (Array.isArray(txs) ? txs : []).filter((t) => !t.deleted);
  app.budgets = (budgetsMeta && budgetsMeta.val) || {};
  app.settings = { ...DEFAULT_SETTINGS, ...(settingsMeta && settingsMeta.val) };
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
  const ids = new Set(sample.map((t) => t.id));
  app.transactions = rows.filter((t) => !ids.has(t.id));
  for (const id of ids) await db.deleteTx(id); // never synced, so nothing to tell other devices
  await db.setMeta('sampleDataPurged', true);
}

export async function addTransaction(t) {
  const now = Date.now();
  const rec = {
    id: t.id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())),
    type: t.type || 'expense',
    amount: Math.abs(Number(t.amount) || 0),
    category: t.category || 'other',
    wallet: t.wallet || 'cash',
    toWallet: t.toWallet || null,
    note: (t.note || '').trim(),
    date: Number(t.date || now),
    createdAt: now,
    updatedAt: t.updatedAt ?? now,
    pending: true // not sent to your other devices yet
  };
  app.transactions.push(rec);
  await db.putTx(rec);
  changed();
  return rec;
}

export async function updateTransaction(id, patch) {
  const i = app.transactions.findIndex((x) => x.id === id);
  if (i < 0) return;
  app.transactions[i] = {
    ...app.transactions[i],
    ...patch,
    amount: patch.amount != null ? Math.abs(Number(patch.amount) || 0) : app.transactions[i].amount,
    updatedAt: stampAfter(app.transactions[i].updatedAt),
    pending: true
  };
  await db.putTx(app.transactions[i]);
  changed();
}

export async function deleteTransaction(id) {
  const t = app.transactions.find((x) => x.id === id);
  if (!t) return;
  app.transactions = app.transactions.filter((x) => x.id !== id);
  // Keep a hidden "deleted" copy so the deletion can reach your other devices.
  await db.putTx({ ...t, deleted: true, updatedAt: stampAfter(t.updatedAt), pending: true });
  changed();
}

// Settings and budgets sync together as one "profile".
async function touchProfile() {
  const previous = (await db.getMeta('profileState'))?.val;
  await db.setMeta('profileState', { updatedAt: stampAfter(previous?.updatedAt), pending: true });
  changed();
}

export function setBudget(category, amount) {
  app.budgets[category] = Math.max(0, Number(amount) || 0);
  db.setMeta('budgets', app.budgets);
  return touchProfile();
}

export function updateSettings(patch) {
  const next = { ...app.settings, ...patch };
  // The goal always counts by the same period as your allowance.
  const every = next.allowanceEvery || 'monthly';
  if (next.goal && next.goal.every !== every) next.goal = { ...next.goal, every };
  app.settings = next;
  db.setMeta('settings', app.settings);
  return touchProfile();
}

// Switching weekly <-> monthly converts your limits to whole numbers. The allowance has its own setting.
export function setPeriod(period) {
  if (!PERIODS[period]) return;
  const factor = periodOf(app.settings).perMonth / PERIODS[period].perMonth;
  if (factor === 1) return;
  const before = { ...app.budgets };
  const last = app.settings.budgetSwitch;
  const after = {};
  for (const id of Object.keys(before)) {
    const value = before[id] || 0;
    // Switching straight back gives your original number, so rounding never adds up.
    if (last?.to?.[id] === value && last.from?.[id] !== undefined) after[id] = last.from[id];
    else after[id] = value > 0 ? Math.max(1, Math.round(value * factor)) : 0;
    app.budgets[id] = after[id];
  }
  db.setMeta('budgets', app.budgets);
  return updateSettings({ budgetPeriod: period, budgetSwitch: { from: before, to: after } });
}

// Switching your allowance between weekly and monthly converts the amounts too.
export function setAllowanceEvery(every) {
  const from = app.settings.allowanceEvery || 'monthly';
  if (!PERIODS[every] || from === every) return;
  const now = { every: from, income: app.settings.monthlyIncome, extra: app.settings.extraIncome || 0 };
  const last = app.settings.allowanceSwitch;
  // Switching straight back gives your original numbers, so rounding never adds up.
  const back = last?.from.every === every && last.income === now.income && last.extra === now.extra;
  const income = back ? last.from.income : convertAmount(now.income, from, every);
  const extra = back ? last.from.extra : convertAmount(now.extra, from, every);
  return updateSettings({ allowanceEvery: every, monthlyIncome: income, extraIncome: extra, allowanceSwitch: { from: now, income, extra } });
}

// Put this week's or month's allowance into a wallet. The fixed id stops it being added twice.
export async function receiveAllowance(key, amount, wallet, every) {
  const id = `allow-${key}`;
  await updateSettings({ monthlyIncome: amount, allowanceWallet: wallet, allowanceEvery: every, allowanceConfirmed: key });
  if (app.transactions.some((t) => t.id === id)) return;
  const note = `${PERIODS[every].label} allowance`;
  await addTransaction({ id, type: 'income', amount, category: 'income', wallet, note });
}

export function addCategory(label, color) {
  const name = label.trim();
  if (!name) return null;
  const list = app.settings.customCategories || [];
  const id = 'c_' + Date.now().toString(36);
  updateSettings({ customCategories: [...list, { id, label: name, color }] });
  return id;
}

export function removeCategory(id) {
  const list = app.settings.customCategories || [];
  setBudget(id, 0);
  return updateSettings({ customCategories: list.map((c) => (c.id === id ? { ...c, hidden: true } : c)) });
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

// "Clear all data" while signed in: record every deletion so other devices drop them too.
export async function clearEverywhere() {
  for (const t of [...app.transactions]) await deleteTransaction(t.id);
  app.budgets = {};
  await db.setMeta('budgets', app.budgets);
  await updateSettings({ ...DEFAULT_SETTINGS });
}