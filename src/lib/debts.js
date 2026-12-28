// Debts are kept in settings, so they sync with your account like everything else there.
import { app, updateSettings, addTransaction } from './store.svelte.js';

export const SOON_DAYS = 3; // "almost due" starts this many days before

export const allDebts = () => app.settings.debts || [];
export const remaining = (d) => Math.max(0, Math.round((d.amount - (d.paid || 0)) * 100) / 100);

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

export function saveDebt(debt) {
  const list = allDebts();
  const exists = list.some((d) => d.id === debt.id);
  return updateSettings({
    debts: exists ? list.map((d) => (d.id === debt.id ? { ...d, ...debt } : d)) : [...list, { ...debt, id: 'd_' + Date.now().toString(36), paid: 0 }]
  });
}

export const removeDebt = (id) => updateSettings({ debts: allDebts().filter((d) => d.id !== id) });

// Paying (or being paid) lowers what is left and, if a wallet is given, moves the money there.
export function payDebt(debt, amount, wallet) {
  const value = Math.min(amount, remaining(debt));
  if (!(value > 0)) return;
  if (wallet) {
    const mine = debt.kind === 'owe';
    addTransaction({
      type: mine ? 'expense' : 'income',
      category: mine ? 'debt' : 'funds',
      amount: value,
      wallet,
      note: mine ? `Debt payment to ${debt.name}` : `Debt paid back by ${debt.name}`
    });
  }
  return saveDebt({ id: debt.id, paid: (debt.paid || 0) + value });
}
