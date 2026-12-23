// Cross-device sync through Supabase.
//
// The app stays local-first: every change is saved in IndexedDB straight away, and sync
// runs on top of that while you're signed in. Each pass sends what changed here, then
// fetches what changed elsewhere. When the same item changed in two places, the newest
// change wins. The database side is in supabase/migrations/.
import * as db from './db.js';
import { load, onLocalChange, stampAfter, clearEverywhere } from './store.svelte.js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const PAGE = 1000; // the most rows Supabase returns per request
const OVERLAP = 5 * 60 * 1000; // re-read a little, in case writes landed out of order

export const sync = $state({
  enabled: Boolean(SUPABASE_URL && SUPABASE_KEY),
  email: '', // the signed-in account, or '' when signed out
  busy: false,
  lastSynced: 0,
  error: ''
});

let client; // loaded on demand, so the app stays light without it
let userId = null;

function getClient() {
  client ||= import('@supabase/supabase-js')
    .then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_KEY))
    .catch((e) => {
      client = undefined;
      throw e;
    });
  return client;
}

const friendly = (message) =>
  /fetch/i.test(message) ? "Can't reach the server. Check your connection." : message;

let started;

// Restores the session and starts listening. Safe to call again (e.g. after a failed load).
export function startSync() {
  if (!sync.enabled) return Promise.resolve();
  started ||= listen().catch((e) => {
    started = undefined;
    throw e;
  });
  return started;
}

async function listen() {
  const supabase = await getClient();
  let channel;

  supabase.auth.onAuthStateChange((_event, session) => {
    const id = session?.user.id ?? null;
    sync.email = session?.user.email ?? '';
    if (id === userId) return;
    userId = id;
    // Deferred: calling back into Supabase from inside this listener can deadlock it.
    setTimeout(() => {
      if (channel) supabase.removeChannel(channel);
      channel = undefined;
      sync.error = '';
      sync.lastSynced = 0;
      if (!id) return;
      // Live updates from other devices. A fresh name each time: a channel that is still
      // closing would otherwise be handed back and reject new listeners.
      channel = supabase
        .channel(`budget-sync-${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => schedule(500))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => schedule(500))
        .subscribe((status) => status === 'SUBSCRIBED' && syncNow());
      syncNow();
    });
  });

  onLocalChange(() => schedule(1000));
  window.addEventListener('online', () => syncNow());
  window.addEventListener('offline', () => (sync.error = 'offline'));
  // Back on this tab: show edits made in other tabs, then fetch other devices' changes.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') load().then(syncNow);
  });
  // A fallback in case the live connection drops.
  setInterval(() => document.visibilityState === 'visible' && syncNow(), 60_000);
}

export async function signIn(email, password) {
  await startSync();
  const supabase = await getClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(friendly(error.message));
  await syncNow();
}

export async function signOut() {
  await syncNow(); // send anything still waiting
  const supabase = await getClient();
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
        await syncOnce(await getClient(), userId);
      } while (again && userId);
      sync.lastSynced = Date.now();
      sync.error = '';
    } catch (e) {
      console.warn('Sync failed', e);
      sync.error = navigator.onLine ? friendly(e.message) : 'offline';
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

async function syncOnce(supabase, uid) {
  const state = (await db.getMeta('sync'))?.val;
  const first = state?.userId !== uid; // first time this device syncs with this account

  // Normally send first. On a first sync, look at what's already online before sending, so
  // a new device can't overwrite the account with its blank defaults.
  if (!first) await push(supabase, uid);
  const remote = await pull(supabase, first ? null : state.cursor);
  let changes = await db.mergeTx(remote.rows.map(fromRow), keepNewest);
  changes += await mergeProfile(remote.profile, first);
  if (first) await queueLocalOnly(remote.rows);
  await db.setMeta('sync', { userId: uid, cursor: remote.cursor });
  if (first) await push(supabase, uid);
  if (changes || first) await load();
}

const unwrap = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

const toRow = (t, uid) => ({
  user_id: uid,
  id: t.id,
  type: t.type === 'income' ? 'income' : 'expense',
  amount: Math.abs(Number(t.amount) || 0),
  category: t.category || 'other',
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
  note: r.note,
  date: r.date,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  deleted: r.deleted,
  pending: false
});

async function push(supabase, uid) {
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
async function pull(supabase, cursor) {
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
