// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
// Sign-in, access and cross-device sync, all through Supabase.
//
// Only people the owner has added in Supabase can use the site: sign-ups are turned off and
// everyone else gets the private screen. The app itself stays local-first: every change is
// saved in IndexedDB straight away, and sync runs on top of that. Each pass sends what
// changed here, then fetches what changed elsewhere. When the same item changed in two
// places, the newest change wins. The database side is in supabase/migrations/.
import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js';
import * as db from './db.js';
import { init, load, onLocalChange, stampAfter, clearEverywhere } from './store.svelte.js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const PAGE = 1000; // the most rows Supabase returns per request
const OVERLAP = 5 * 60 * 1000; // re-read a little, in case writes landed out of order
const REMEMBERED = 'budget-planner-account'; // localStorage: who is signed in on this device

// An invite or password-reset link signs the person in, but they still need a password.
// Note it now, because Supabase removes it from the address as soon as it starts.
const NEW_PASSWORD = 'budget-planner-new-password';
if (/[#&]type=(invite|recovery)/.test(location.hash)) sessionStorage.setItem(NEW_PASSWORD, '1');

export const sync = $state({
  needsPassword: Boolean(sessionStorage.getItem(NEW_PASSWORD)),
  enabled: Boolean(SUPABASE_URL && SUPABASE_KEY),
  access: 'checking', // then 'locked' (show the private screen) or 'open'
  email: '',
  busy: false,
  lastSynced: 0,
  unsent: false, // changes made here that haven't reached the server yet
  error: '' // why the last attempt failed: '' (it didn't), 'offline' or a message
});

// A paused free project answers 540. Treat that like any other outage, so people stay
// signed in and keep using the copy on their device.
async function tolerantFetch(...args) {
  const res = await fetch(...args);
  return res.status === 540 ? new Response(res.body, { status: 503, headers: res.headers }) : res;
}

const supabase = sync.enabled ? createClient(SUPABASE_URL, SUPABASE_KEY, { global: { fetch: tolerantFetch } }) : null;

const friendly = (e) =>
  isAuthRetryableFetchError(e) || e.status >= 500 || /fetch|load failed|networkerror/i.test(e.message)
    ? "Can't reach the server."
    : e.message;

let account = null; // whose data this page is showing
let userId = null; // set once that data is open, which is when syncing may start
let listening = false; // to other devices' changes, live

// Decides whether this visitor gets in, then opens their data.
export function startSync() {
  if (!sync.enabled) {
    // No Supabase settings: a local-only planner without accounts.
    init().then(() => (sync.access = 'open'));
    return;
  }
  // Someone who signed in on this device before gets straight in, even without a
  // connection. If the server no longer accepts them, the page locks.
  const remembered = recall();
  if (remembered) openFor(remembered);

  supabase.auth.onAuthStateChange((event, session) => {
    // Deferred: calling back into Supabase from inside this listener can deadlock it.
    setTimeout(() => authChanged(event, session?.user));
  });
  onLocalChange(() => {
    sync.unsent = true;
    schedule(1000);
  });
  window.addEventListener('online', () => syncNow());
  window.addEventListener('offline', () => (sync.error = 'offline'));
  // Back on this tab: show edits made in other tabs, then fetch other devices' changes.
  document.addEventListener('visibilitychange', () => {
    if (userId && document.visibilityState === 'visible') load().then(syncNow);
  });
  // A fallback in case the live connection drops.
  setInterval(() => document.visibilityState === 'visible' && syncNow(), 60_000);
}

async function authChanged(event, user) {
  if (user) {
    openFor(user);
    // The token may only now have been renewed, say after a start with no connection.
    if (userId) listen();
    return;
  }
  if (event === 'SIGNED_OUT') return lock();
  if (event !== 'INITIAL_SESSION') return;
  // No usable session. That's final, unless the server just couldn't be reached to renew it.
  const { data, error } = await supabase.auth.getSession();
  if (data.session) openFor(data.session.user);
  else if (!account || !isAuthRetryableFetchError(error)) lock();
}

function lock() {
  localStorage.removeItem(REMEMBERED);
  if (account) location.reload(); // drop everything that's in memory
  else sync.access = 'locked';
}

function openFor({ id, email }) {
  localStorage.setItem(REMEMBERED, JSON.stringify({ id, email }));
  if (account && account !== id) return location.reload(); // someone else signed in, in another tab
  sync.email = email;
  if (account) return;
  account = id;
  open(id);
}

function recall() {
  try {
    return JSON.parse(localStorage.getItem(REMEMBERED));
  } catch {
    return null;
  }
}

async function open(id) {
  try {
    await useAccountData(id);
  } catch (e) {
    console.error('Could not open saved data', e);
  }
  await init();
  sync.unsent = await hasUnsent().catch(() => false);
  userId = id;
  sync.access = 'open';
  listen();
  syncNow(); // every visit starts with a sync
  checkStillAllowed();
}

// Data saved before accounts existed goes to whoever signs in on the device first.
// Everyone else who signs in there gets a separate database.
async function useAccountData(id) {
  db.useDatabase();
  const owner = (await db.getMeta('owner'))?.val ?? (await db.getMeta('sync'))?.val?.userId;
  if (!owner || owner === id) await db.setMeta('owner', id);
  else db.useDatabase(id);
}

// The owner may have removed this person since their last visit.
async function checkStillAllowed() {
  const { error } = await supabase.auth.getUser();
  if ([401, 403, 404].includes(error?.status)) await supabase.auth.signOut({ scope: 'local' });
}

// Hear about other devices' changes as they happen. The channel has to join with this
// person's token: one that joins before the token is ready receives nothing.
async function listen() {
  const { data } = await supabase.auth.getSession(); // renews an expired token first
  if (!data.session || listening) return;
  listening = true;
  await supabase.realtime.setAuth();
  supabase
    .channel('budget-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => schedule(500))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => schedule(500))
    .subscribe((status) => status === 'SUBSCRIBED' && syncNow());
}

export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(friendly(error));
}

export async function setPassword(password) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(friendly(error));
  sessionStorage.removeItem(NEW_PASSWORD);
  sync.needsPassword = false;
}

export async function signOut() {
  // Send anything still waiting, without hanging if there's no connection. Whatever isn't
  // sent stays on this device and goes out the next time this person signs in here.
  await Promise.race([syncNow(), new Promise((done) => setTimeout(done, 5000))]);
  await supabase.auth.signOut({ scope: 'local' });
}

// "Clear all data" while signed in: pick up anything new first, then delete it everywhere.
export async function clearAccount() {
  await syncNow();
  await clearEverywhere();
  await syncNow();
}

let timer;
function schedule(ms) {
  clearTimeout(timer);
  timer = setTimeout(syncNow, ms);
}

let running = null;
let again = false;

// One pass at a time. A request made during a pass queues another one after it.
export function syncNow() {
  if (!userId) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    sync.busy = true;
    try {
      do {
        again = false;
        await requireSession();
        await syncOnce(userId);
      } while (again);
      sync.unsent = await hasUnsent();
      sync.lastSynced = Date.now();
      sync.error = '';
    } catch (e) {
      console.warn('Sync failed', e);
      sync.error = navigator.onLine ? friendly(e) : 'offline';
    } finally {
      sync.busy = false;
      running = null;
      // A pass that failed can leave a queued request behind (e.g. the connection just
      // came back); don't drop it.
      if (again) {
        again = false;
        schedule(2000);
      }
    }
  })();
  return running;
}

// Without a live session the server would only refuse, with a less helpful message.
async function requireSession() {
  const { data, error } = await supabase.auth.getSession();
  if (!data.session) throw error ?? new Error('Please sign in again.');
}

async function hasUnsent() {
  const rows = await db.getAllTx();
  return rows.some((t) => t.pending) || Boolean((await db.getMeta('profileState'))?.val?.pending);
}

async function syncOnce(uid) {
  const state = (await db.getMeta('sync'))?.val;
  const first = state?.userId !== uid; // first time this device syncs with this account

  // Normally send first. On a first sync, look at what's already online before sending, so
  // a new device can't overwrite the account with its blank defaults.
  if (!first) await push(uid);
  const remote = await pull(first ? null : state.cursor);
  let changes = await db.mergeTx(remote.rows.map(fromRow), keepNewest);
  changes += await mergeProfile(remote.profile, first);
  if (first) await queueLocalOnly(remote.rows);
  await db.setMeta('sync', { userId: uid, cursor: remote.cursor });
  if (first) await push(uid);
  if (changes || first) await load();
}

const unwrap = ({ data, error, status }) => {
  if (error) throw Object.assign(new Error(error.message), { status });
  return data;
};

const toRow = (t, uid) => ({
  user_id: uid,
  id: t.id,
  type: ['income', 'transfer'].includes(t.type) ? t.type : 'expense',
  amount: Math.abs(Number(t.amount) || 0),
  category: t.category || 'other',
  wallet: t.wallet || 'cash',
  to_wallet: t.toWallet || null,
  note: t.note || '',
  date: Math.round(Number(t.date) || t.createdAt),
  created_at: Math.round(t.createdAt || t.date),
  updated_at: Math.round(t.updatedAt || t.createdAt),
  deleted: Boolean(t.deleted)
});

const fromRow = (r) => ({
  id: r.id,
  type: r.type,
  amount: Number(r.amount),
  category: r.category,
  wallet: r.wallet,
  toWallet: r.to_wallet,
  note: r.note,
  date: r.date,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  deleted: r.deleted,
  pending: false
});

async function push(uid) {
  const pending = (await db.getAllTx()).filter((t) => t.pending);
  for (let i = 0; i < pending.length; i += PAGE) {
    const batch = pending.slice(i, i + PAGE);
    const rows = batch.map((t) => toRow(t, uid));
    unwrap(await supabase.from('transactions').upsert(rows, { onConflict: 'user_id,id' }));
    await db.mergeTx(batch, markSent);
  }

  const state = (await db.getMeta('profileState'))?.val;
  if (!state?.pending) return;
  const [settings, budgets] = await Promise.all([db.getMeta('settings'), db.getMeta('budgets')]);
  unwrap(
    await supabase.from('profiles').upsert({
      user_id: uid,
      settings: settings?.val ?? {},
      budgets: budgets?.val ?? {},
      updated_at: state.updatedAt
    })
  );
  const latest = (await db.getMeta('profileState'))?.val;
  if (latest?.updatedAt === state.updatedAt) await db.setMeta('profileState', { ...latest, pending: false });
}

// Mark a row as sent, unless it changed again while it was on its way.
function markSent(current, sent) {
  if (!current || current.updatedAt !== sent.updatedAt) return undefined;
  return current.deleted ? null : { ...current, pending: false };
}

// Transactions changed since `cursor` (all of them when null), plus the profile.
async function pull(cursor) {
  const since = cursor && new Date(Date.parse(cursor) - OVERLAP).toISOString();
  const rows = [];
  for (;;) {
    let query = supabase.from('transactions').select('*').order('id').limit(PAGE);
    if (since) query = query.gt('synced_at', since);
    if (rows.length) query = query.gt('id', rows[rows.length - 1].id);
    const page = unwrap(await query);
    if (!page.length) break;
    rows.push(...page);
  }
  const profile = unwrap(await supabase.from('profiles').select('*').maybeSingle());
  const newest = rows.reduce((max, r) => Math.max(max, Date.parse(r.synced_at)), Date.parse(cursor) || 0);
  return { rows, profile, cursor: newest ? new Date(newest).toISOString() : null };
}

// `local` is what's stored here (possibly nothing); `incoming` is the server's copy.
function keepNewest(local, incoming) {
  if (local?.pending && local.updatedAt > incoming.updatedAt) return undefined; // ours is newer
  if (incoming.deleted) return local ? null : undefined;
  if (local && !local.pending && local.updatedAt === incoming.updatedAt) return undefined; // have it
  return incoming;
}

// First sync on a device: anything stored only here gets uploaded.
async function queueLocalOnly(remoteRows) {
  const online = new Set(remoteRows.map((r) => r.id));
  const localOnly = (await db.getAllTx()).filter((t) => !online.has(t.id));
  await db.mergeTx(localOnly, (t) =>
    t && (t.deleted ? null : { ...t, updatedAt: t.updatedAt || t.createdAt, pending: true })
  );
}

const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

// Apply the account's settings and budgets. On a device's first sync the account wins, but
// a value filled in here is never replaced by a blank one. Returns 1 if anything changed.
async function mergeProfile(remote, first) {
  const [state, settingsMeta, budgetsMeta] = await Promise.all(
    ['profileState', 'settings', 'budgets'].map(async (id) => (await db.getMeta(id))?.val)
  );
  const local = { settings: settingsMeta ?? {}, budgets: budgetsMeta ?? {} };

  if (!remote) {
    // Nothing online yet: upload this device's setup, if it has one.
    if (first && local.settings.onboarded) {
      await db.setMeta('profileState', { updatedAt: stampAfter(state?.updatedAt), pending: true });
    }
    return 0;
  }
  if (!first) {
    if (state?.pending && state.updatedAt > remote.updated_at) return 0; // ours is newer
    if (state?.updatedAt === remote.updated_at) return 0; // already have it
  }

  let { settings, budgets, updated_at: updatedAt } = remote;
  let pending = false;
  if (first) {
    settings = { ...settings };
    for (const [key, value] of Object.entries(local.settings)) settings[key] ||= value;
    budgets = { ...local.budgets, ...budgets };
    if (!same(settings, remote.settings) || !same(budgets, remote.budgets)) {
      updatedAt = stampAfter(updatedAt);
      pending = true;
    }
  }
  await db.setMeta('settings', settings);
  await db.setMeta('budgets', budgets);
  await db.setMeta('profileState', { updatedAt, pending });
  return 1;
}
