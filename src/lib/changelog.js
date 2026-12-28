// Update log. For every new update, add an entry at the TOP with a higher version number.
// Each person sees the newest entry once, the first time they open Ledgerly after it.
export const CHANGELOG = [
  {
    version: '1.1',
    date: 'December 28, 2026',
    changes: [
      'New Debts section to track what you owe and what others owe you.',
      'A reminder appears when a debt is almost due, due today or overdue.',
      'Filter your transactions by Money in or Money out.',
      'Adding a new category is clearer.',
      '"Other" now always stays at the bottom of the category list.'
    ]
  }
];

export const VERSION = CHANGELOG[0].version;

const KEY = 'ledgerly-seen-version';

export function hasSeenUpdate() {
  try {
    return localStorage.getItem(KEY) === VERSION;
  } catch {
    return false;
  }
}

export function markUpdateSeen() {
  try {
    localStorage.setItem(KEY, VERSION);
  } catch {
    // Private browsing can block storage; the log just shows again next time.
  }
}
