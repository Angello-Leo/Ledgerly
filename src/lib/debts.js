// Debts are kept in settings, so they sync with your account like everything else there.
import { app, updateSettings, addTransaction, updateTransaction, deleteTransaction } from './store.svelte.js';

export const SOON_DAYS = 3; // "almost due" starts this many days before

// Money you lent sits here until it is paid back. It is a transfer, so it is never
// counted as spending or as earnings.
export const LENT = 'lent';

export const allDebts = () => app.settings.debts || [];
const cents = (n) => Math.round(n * 100) / 100;
export const interestOf = (d) => cents((d.charges || []).reduce((s, c) => s + c.amount, 0));
export const totalDue = (d) => cents(d.amount + interestOf(d));
export const remaining = (d) => Math.max(0, cents(totalDue(d) - (d.paid || 0)));
export const EVERY = { daily: 'day', weekly: 'week', monthly: 'month' };

// The wallet you will pay from, or the one the money you lent came out of.
export const walletOfDebt = (d) => (d.kind === 'owe' ? d.wallet : app.transactions.find((t) => t.id === d.txId)?.wallet) || '';

// Unpaid debts per wallet. Ones with no wallet (or a removed one) go under 'all'.
export function debtsByWallet(walletIds) {
  const out = {};
  for (const d of allDebts()) {
    const left = remaining(d);
    if (!left) continue;
    const id = walletIds.includes(walletOfDebt(d)) ? walletOfDebt(d) : 'all';
    out[id] ||= { owe: 0, owed: 0 };
    out[id][d.kind] = cents(out[id][d.kind] + left);
  }
  return out;
}
export const totalOf = (kind) => allDebts().filter((d) => d.kind === kind).reduce((s, d) => s + remaining(d), 0);

export function daysLeft(due, now = new Date()) {
  const [y, m, d] = due.split('-').map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(y, m - 1, d) - today) / 86_400_000);
}

export function dueText(debt) {
  const n = daysLeft(debt.due);
  if (n < 0) return `Overdue by ${-n} day${n === -1 ? '' : 's'}`;
  if (n === 0) return 'Due today';
  if (n === 1) return 'Due tomorrow';
  return `Due in ${n} days`;
}

export const isUrgent = (d) => remaining(d) > 0 && daysLeft(d.due) <= SOON_DAYS;
export const urgentDebts = () => allDebts().filter(isUrgent).sort((a, b) => a.due.localeCompare(b.due));

// `wallet` is where lent money came from. Borrowing never touches your wallets.
export function saveDebt(debt, wallet) {
  const list = allDebts();
  const old = list.find((d) => d.id === debt.id);
  const next = old ? { ...old, ...debt } : { ...debt, id: 'd_' + Date.now().toString(36), paid: 0 };
  if (next.kind === 'owed' && wallet) {
    const entry = { amount: next.amount, wallet, note: `Lent to ${next.name}` };
    if (next.txId) updateTransaction(next.txId, entry);
    else if (!old) {
      next.txId = `lend-${next.id}`;
      addTransaction({ ...entry, id: next.txId, type: 'transfer', category: 'transfer', toWallet: LENT });
    }
  }
  return updateSettings({ debts: old ? list.map((d) => (d.id === next.id ? next : d)) : [...list, next] });
}

export function removeDebt(id) {
  const debt = allDebts().find((d) => d.id === id);
  // Nothing paid back yet: treat it as a mistake and return the money to the wallet.
  if (debt?.txId && !(debt.paid > 0)) deleteTransaction(debt.txId);
  return updateSettings({ debts: allDebts().filter((d) => d.id !== id) });
}

// Paying (or being paid) lowers what is left and, if a wallet is given, moves the money.
export function payDebt(debt, amount, wallet) {
  const value = Math.min(amount, remaining(debt));
  if (!(value > 0)) return;
  // A payment covers unpaid interest first. Interest you receive is money earned.
  const interest = debt.kind === 'owed' ? cents(Math.min(value, Math.max(0, interestOf(debt) - (debt.interestPaid || 0)))) : 0;
  const principal = cents(value - interest);
  if (wallet) {
    // The id remembers which debt a payment belongs to, so deleting it can undo it.
    const id = `pay-${debt.id}-${Date.now().toString(36)}`;
    if (debt.kind === 'owe') {
      addTransaction({ id, type: 'expense', category: 'debt', amount: value, wallet, note: `Debt payment to ${debt.name}` });
    } else {
      if (principal > 0) addTransaction({ id, type: 'transfer', category: 'transfer', amount: principal, wallet: LENT, toWallet: wallet, note: `Paid back by ${debt.name}` });
      if (interest > 0) addTransaction({ id: `${id}-int`, type: 'income', category: 'funds', amount: interest, wallet, note: `Interest from ${debt.name}` });
    }
  }
  return updateSettings({
    debts: allDebts().map((d) =>
      d.id === debt.id ? { ...d, paid: cents((d.paid || 0) + value), interestPaid: cents((d.interestPaid || 0) + interest) } : d
    )
  });
}

export const isPayment = (t) => String(t.id).startsWith('pay-');

const lendingDebt = (t) => allDebts().find((d) => d.txId === t.id);
// Payments saved before this version have no link, so those are matched by their note.
function paidDebt(t) {
  if (isPayment(t)) return allDebts().find((d) => t.id.startsWith(`pay-${d.id}-`));
  const found = allDebts().filter((d) =>
    d.kind === 'owe'
      ? t.category === 'debt' && t.note === `Debt payment to ${d.name}`
      : t.wallet === LENT && t.note === `Paid back by ${d.name}`
  );
  return found.length === 1 ? found[0] : undefined;
}

// Delete a transaction and keep the Debts page in step with it.
export function deleteEntry(t) {
  const lent = lendingDebt(t);
  if (lent) {
    if (!confirm(`This also deletes the debt with ${lent.name} and any repayments of it. Continue?`)) return;
    // Repayments go too, or that money would be in your wallet twice.
    const repaid = app.transactions.filter((x) => x.type === 'transfer' && x.wallet === LENT && paidDebt(x)?.id === lent.id);
    for (const x of repaid) deleteTransaction(x.id);
    updateSettings({ debts: allDebts().filter((d) => d.id !== lent.id) });
    return deleteTransaction(t.id);
  }
  const debt = paidDebt(t);
  if (debt) {
    if (!confirm(`This payment is also removed from the debt with ${debt.name}. Continue?`)) return;
    const interest = String(t.id).endsWith('-int') ? t.amount : 0;
    updateSettings({
      debts: allDebts().map((d) =>
        d.id === debt.id
          ? { ...d, paid: Math.max(0, cents((d.paid || 0) - t.amount)), interestPaid: Math.max(0, cents((d.interestPaid || 0) - interest)) }
          : d
      )
    });
  }
  return deleteTransaction(t.id);
}

// ---- Interest on overdue money you lent ----

// The n-th interest date. The 31st becomes the last day in shorter months.
function interestDate({ start, every }, n) {
  const [y, m, d] = start.split('-').map(Number);
  if (every !== 'monthly') return new Date(y, m - 1, d + n * (every === 'weekly' ? 7 : 1));
  return new Date(y, m - 1 + n, Math.min(d, new Date(y, m + n, 0).getDate()));
}

export const nextInterest = (d) => interestDate(d.interest, d.interest.count || 0);

// Adds every charge that has come due, including ones missed while the app was closed.
export function applyInterest(now = new Date()) {
  let changed = false;
  const debts = allDebts().map((debt) => {
    const rule = debt.interest;
    if (debt.kind !== 'owed' || !rule || remaining(debt) <= 0) return debt;
    let count = rule.count || 0;
    const charges = [...(debt.charges || [])];
    for (let date = interestDate(rule, count); date <= now; date = interestDate(rule, ++count)) {
      if (daysLeft(debt.due, date) >= 0) continue; // not overdue on that day
      // A percentage is of the unpaid original amount, so interest never earns interest.
      const unpaid = Math.min(debt.amount, remaining(debt));
      const amount = cents(rule.type === 'percent' ? (unpaid * rule.value) / 100 : rule.value);
      if (amount > 0) charges.push({ date: date.getTime(), amount });
    }
    if (count === (rule.count || 0)) return debt;
    changed = true;
    return { ...debt, charges, interest: { ...rule, count } };
  });
  if (changed) updateSettings({ debts });
}

export function setInterest(id, rule) {
  updateSettings({ debts: allDebts().map((d) => (d.id === id ? { ...d, interest: rule } : d)) });
  applyInterest();
}

export const unseenInterest = () => allDebts().filter((d) => (d.charges?.length || 0) > (d.chargesSeen || 0));
export const markInterestSeen = () =>
  updateSettings({ debts: allDebts().map((d) => (d.charges ? { ...d, chargesSeen: d.charges.length } : d)) });
