// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
// Currency support. Amounts are always stored in Philippine Peso (PHP) as the
// base unit; everything is converted to the chosen display currency at render time.
// `rate` = display units per 1 PHP.
export const CURRENCIES = {
  PHP: { code: 'PHP', symbol: '₱', label: 'Philippine Peso', locale: 'en-PH', rate: 1 },
  USD: { code: 'USD', symbol: '$', label: 'US Dollar',       locale: 'en-US', rate: 0.0179 },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro',             locale: 'en-IE', rate: 0.0166 },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound',    locale: 'en-GB', rate: 0.0142 },
  SGD: { code: 'SGD', symbol: 'S$', label: 'Singapore Dollar', locale: 'en-SG', rate: 0.0239 },
  JPY: { code: 'JPY', symbol: '¥', label: 'Japanese Yen',     locale: 'ja-JP', rate: 2.78 },
  INR: { code: 'INR', symbol: '₹', label: 'Indian Rupee',     locale: 'en-IN', rate: 1.49 }
};

export function fmt(amount, code = 'PHP', { compact = false } = {}) {
  const c = CURRENCIES[code] || CURRENCIES.PHP;
  const v = (amount || 0) * (c.rate || 1);
  try {
    return new Intl.NumberFormat(c.locale, {
      style: 'currency',
      currency: c.code,
      notation: compact ? 'compact' : 'standard',
      maximumFractionDigits: compact ? 1 : 2
    }).format(v);
  } catch {
    return c.symbol + v.toFixed(2);
  }
}

export function symbolOf(code = 'PHP') {
  return (CURRENCIES[code] || CURRENCIES.PHP).symbol;
}

export function pct(n, digits = 0) {
  if (!isFinite(n)) return '0%';
  return (n * 100).toFixed(digits) + '%';
}

// "1.2k" style for compact axis labels.
export function compactNum(n, code = 'PHP') {
  const c = CURRENCIES[code] || CURRENCIES.PHP;
  return new Intl.NumberFormat(c.locale, { notation: 'compact', maximumFractionDigits: 1 }).format(
    (n || 0) * (c.rate || 1)
  );
}
