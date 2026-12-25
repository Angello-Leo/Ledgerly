// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
// Month keys are 'YYYY-MM' strings (the unit of a budget / analytics period).
export function monthKey(d = new Date()) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`;
}

export function parseMonth(key) {
  const [y, m] = key.split('-').map(Number);
  return { y, m };
}

export function startOfMonth(key) {
  const { y, m } = parseMonth(key);
  return new Date(y, m - 1, 1).getTime();
}

export function endOfMonth(key) {
  const { y, m } = parseMonth(key);
  return new Date(y, m, 0, 23, 59, 59, 999).getTime();
}

export function rangeForMonth(key) {
  return { start: startOfMonth(key), end: endOfMonth(key) };
}

export function addMonths(key, n) {
  const { y, m } = parseMonth(key);
  const d = new Date(y, m - 1 + n, 1);
  return monthKey(d);
}

export function listMonths(n = 12, end = monthKey()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(addMonths(end, -i));
  return out;
}

export function daysInMonth(key) {
  const { y, m } = parseMonth(key);
  return new Date(y, m, 0).getDate();
}

export function todayKey() {
  return monthKey(new Date());
}

// Whole days remaining in the current month, not counting today.
export function daysLeftInMonth(d = new Date()) {
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return last.getDate() - d.getDate();
}

export function monthLabel(key) {
  const { y, m } = parseMonth(key);
  return new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

export function shortMonth(key) {
  const { y, m } = parseMonth(key);
  return new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'short' });
}

export function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function shortDate(ts) {
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function weekday(ts) {
  return new Date(ts).getDay();
}
