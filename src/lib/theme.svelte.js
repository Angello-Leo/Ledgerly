// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
// Theme store (runes module). Persists to localStorage, respects OS preference.
function initial() {
  try {
    const saved = localStorage.getItem('bp_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {}
  return 'light';
}

export const theme = $state({ value: initial() });

export function applyTheme() {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme.value;
  document.documentElement.style.colorScheme = theme.value;
  try {
    localStorage.setItem('bp_theme', theme.value);
  } catch {}
}

export function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark';
  applyTheme();
}

applyTheme();
