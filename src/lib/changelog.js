// Update log. For every new update, add an entry at the TOP with a higher version number.
// Each person sees the newest entry once, the first time they open Ledgerly after it.
export const CHANGELOG = [
  {
    version: '1.2.0',
    date: 'December 28, 2026',
    changes: [
      'Lending money now takes it from the wallet you choose.',
      'Your total money shows what you owe in red and what is owed to you in green.',
      'Expenses now shows only what you spent, by month or by the day you pick.',
      'Repeat a frequent expense with one tap.',
      'Safe to spend today shows how much you can use based on your budget, on Expenses and Budget.',
      'New Goals section with a one-year savings goal, weekly or monthly targets and a streak.',
      'Plan your purchases and see if you can afford them.',
      'Long notes are no longer cut off on phones.'
    ]
  },
  {
    version: '1.1.0',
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
