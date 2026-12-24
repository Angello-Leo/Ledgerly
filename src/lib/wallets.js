// Wallets: where your money is. Balances are worked out from your transactions.
import { app, updateSettings } from './store.svelte.js';

export const WALLETS = [
  { id: 'cash', label: 'Cash' },
  { id: 'gcash', label: 'GCash' },
  { id: 'bank', label: 'Bank' }
];

export function allWallets() {
  return [...WALLETS, ...(app.settings.customWallets || []).filter((w) => !w.hidden)];
}

export function walletName(id = 'cash') {
  const all = [...WALLETS, ...(app.settings.customWallets || [])];
  return all.find((w) => w.id === id)?.label || 'Cash';
}

export const usesWallet = (t, id) => (t.wallet || 'cash') === id || (t.type === 'transfer' && t.toWallet === id);

// Money in minus money out, from transactions only.
function movement(id) {
  let sum = 0;
  for (const t of app.transactions) {
    const from = (t.wallet || 'cash') === id;
    if (t.type === 'transfer') {
      if (from) sum -= t.amount;
      if (t.toWallet === id) sum += t.amount;
    } else if (from) sum += t.type === 'income' ? t.amount : -t.amount;
  }
  return sum;
}

export function balanceOf(id) {
  return Math.round(((app.settings.walletStart?.[id] || 0) + movement(id)) * 100) / 100;
}

// "This is what's in the wallet right now": saved as a starting amount behind the scenes.
export function setBalance(id, amount) {
  const start = (Number(amount) || 0) - movement(id);
  return updateSettings({ walletStart: { ...app.settings.walletStart, [id]: start } });
}

export function addWallet(label) {
  const name = label.trim();
  if (!name) return;
  const list = app.settings.customWallets || [];
  return updateSettings({ customWallets: [...list, { id: 'w_' + Date.now().toString(36), label: name }] });
}

export function removeWallet(id) {
  const list = app.settings.customWallets || [];
  return updateSettings({ customWallets: list.map((w) => (w.id === id ? { ...w, hidden: true } : w)) });
}
