// Debts are kept in settings, so they sync with your account like everything else there.
import { app, updateSettings, addTransaction, updateTransaction, deleteTransaction } from './store.svelte.js';

export const SOON_DAYS = 3; // "almost due" starts this many days before

// Money you lent sits here until it is paid back. It is a transfer, so it is never
// counted as spending or as earnings.
export const LENT = 'lent';

export const allDebts = () => app.settings.debts || [];
export const remaining = (d) => Math.max(0, Math.round((d.amount - (d.paid || 0)) * 100) / 100);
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
  if (wallet) {
    addTransaction(
      debt.kind === 'owe'
        ? { type: 'expense', category: 'debt', amount: value, wallet, note: `Debt payment to ${debt.name}` }
        : { type: 'transfer', category: 'transfer', amount: value, wallet: LENT, toWallet: wallet, note: `Paid back by ${debt.name}` }
    );
  }
  return updateSettings({ debts: allDebts().map((d) => (d.id === debt.id ? { ...d, paid: (d.paid || 0) + value } : d)) });
}
