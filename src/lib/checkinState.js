import { app, updateSettings } from './store.svelte.js';
import { goalsOpen } from './launch.svelte.js';
import { checkIn } from './checkin.js';

export const currentCheckIn = () => checkIn(app);

export const hasUnread = () =>
  goalsOpen() && app.ready && app.settings.onboarded && app.transactions.length > 0 && !(app.settings.checkinSeen || []).includes(currentCheckIn().key);

export function markRead(key) {
  const seen = app.settings.checkinSeen || [];
  if (!seen.includes(key)) updateSettings({ checkinSeen: [...seen, key].slice(-12) });
}
