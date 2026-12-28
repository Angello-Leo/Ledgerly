import { app } from './store.svelte.js';

// Default spending categories. Colors are chosen to read well in both light and dark.
export const CATEGORIES = [
  { id: 'food',          label: 'Food & Dining',    color: '#f97316' },
  { id: 'groceries',     label: 'Groceries',        color: '#22c55e' },
  { id: 'transport',     label: 'Transport',        color: '#3b82f6' },
  { id: 'shopping',      label: 'Shopping',         color: '#a855f7' },
  { id: 'bills',         label: 'Bills & Utilities',color: '#ef4444' },
  { id: 'housing',       label: 'Housing & Rent',   color: '#6366f1' },
  { id: 'health',        label: 'Health',           color: '#14b8a6' },
  { id: 'entertainment', label: 'Entertainment',    color: '#ec4899' },
  { id: 'subscriptions', label: 'Subscriptions',    color: '#8b5cf6' },
  { id: 'education',     label: 'Education',        color: '#0ea5e9' },
  { id: 'savings',       label: 'Savings',          color: '#10b981' },
  { id: 'debt',          label: 'Debt payments',    color: '#f43f5e' },
  { id: 'other',         label: 'Other',            color: '#64748b' }
];

const catMap = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

// Built-in categories plus the ones you added (deleted ones are left out of lists).
export function allCategories() {
  const list = [...CATEGORIES, ...(app.settings.customCategories || []).filter((c) => !c.hidden)];
  // "Other" always goes last, after your own categories too.
  return [...list.filter((c) => c.id !== 'other'), catMap.other];
}

// Also finds deleted custom categories, so old expenses keep their name.
export function cat(id) {
  if (id === 'funds') return { id, label: 'Added funds', color: '#0ea5e9' };
  if (id === 'income') return { id, label: 'Allowance', color: '#10b981' };
  return (
    catMap[id] ||
    (app.settings.customCategories || []).find((c) => c.id === id) || { id: id || 'other', label: id || 'Other', color: '#64748b' }
  );
}
