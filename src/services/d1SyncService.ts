import { storage, STORAGE_KEYS } from './storage';
import { fingerprint, recordKey, SYNC_COLLECTIONS, type SyncChange, type SyncRecord, type SyncValue } from '../sync/protocol';

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
type SyncListener = (state: SyncState, message?: string) => void;
type Mark = { revision: number; hash: string };
const META = 'zenkurun_cloud_baseline_v2';
const fields = {
  activities: STORAGE_KEYS.ACTIVITIES, recovery: STORAGE_KEYS.RECOVERY, shoes: STORAGE_KEYS.SHOES,
  weeklyPlan: STORAGE_KEYS.WEEKLY_PLAN, goalSettings: STORAGE_KEYS.GOAL_SETTINGS,
};
const isLoopback = () => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !import.meta.env.VITE_LOCAL_SYNC;
const events = new Set<SyncListener>();
let timer: ReturnType<typeof setTimeout> | undefined;
let busy = false, again = false;
let lastState: SyncState = 'idle';
let lastMessage: string | undefined;
let onUpdate: (() => void) | undefined;

function notify(state: SyncState, message?: string) {
  lastState = state; lastMessage = message;
  events.forEach(cb => cb(state, message));
}
function snapshot() {
  const output = new Map<string, SyncValue>();
  for (const kind of SYNC_COLLECTIONS) {
    const local = storage.get<SyncValue[] | SyncValue | null>(fields[kind], null);
    if (!local) continue;
    for (const value of Array.isArray(local) ? local : [local]) {
      if (!value || typeof value !== 'object') continue;
      const key = recordKey(kind, value);
      if (key) output.set(key, value);
    }
  }
  return output;
}
function getBaseline() {
  return new Map<string, Mark>(storage.get<[string, Mark][]>(META, []));
}
function writeLocal(data: Map<string, SyncValue>) {
  for (const kind of SYNC_COLLECTIONS) {
    const singleton = kind === 'weeklyPlan' || kind === 'goalSettings';
    const next = singleton ? data.get(kind) ?? null :
      [...data].filter(([key]) => key.startsWith(kind + ':')).map(([, value]) => value)
        .sort((a, b) => String(b.date ?? b.createdAt ?? '').localeCompare(String(a.date ?? a.createdAt ?? ''))
          || String(a.id ?? '').localeCompare(String(b.id ?? '')));
    const old = storage.get<SyncValue | SyncValue[] | null>(fields[kind], singleton ? null : []);
    if (JSON.stringify(old) !== JSON.stringify(next) && !storage.set(fields[kind], next, false)) {
      throw new Error('Device storage is full. Cloud data was not fully downloaded.');
    }
  }
}
function changes(local: Map<string, SyncValue>, base: Map<string, Mark>): SyncChange[] {
  return [...new Set([...local.keys(), ...base.keys()])].flatMap(key => {
    const mark = base.get(key);
    const value = local.get(key) ?? null;
    return fingerprint(value) === (mark?.hash ?? '') ? [] : [{ key, value, base: mark?.revision ?? 0 }];
  });
}
function selectBatch(pending: SyncChange[]) {
  const selected: SyncChange[] = [];
  let bytes = 2;
  let oversized = false;
  for (const c of pending) {
    const size = new TextEncoder().encode(JSON.stringify(c)).byteLength + 1;
    if (size > 1_500_000) { oversized = true; continue; }
    if (selected.length === 30 || bytes + size > 1_500_000) break;
    selected.push(c); bytes += size;
  }
  return { selected, oversized };
}
function view(response: Response) {
  return response.json().catch(() => null);
}
function isSyncView(value: any): value is { version: 2; records: SyncRecord[]; conflicts: string[] } {
  return value?.version === 2 && Array.isArray(value.records) && Array.isArray(value.conflicts);
}
async function cycle() {
  if (isLoopback()) { notify('idle', 'Local preview: cloud sync is off.'); return; }
  if (!navigator.onLine) { notify('offline', 'Offline. Changes are saved on this device.'); return; }

  const before = snapshot();
  const base = getBaseline();
  const pending = changes(before, base);
  const { selected, oversized } = selectBatch(pending);
  const selectedKeys = new Set(selected.map(c => c.key));
  const unsentKeys = new Set(pending.filter(c => !selectedKeys.has(c.key)).map(c => c.key));
  if (selected.length || lastState === 'idle' || lastState === 'offline') notify('syncing', 'Syncing in the background.');
  const signal = AbortSignal.timeout(15_000);
  const response = await fetch('/api/sync', {
    signal, cache: 'no-store', credentials: 'same-origin',
    ...(selected.length ? {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(selected),
    } : {}),
  });
  const body = await view(response);
  if (!response.ok || !isSyncView(body)) {
    if (response.status === 401 || response.status === 403 || response.redirected) {
      throw new Error('Sign in to the private ZenkuRun site to sync. Changes stay on this device.');
    }
    throw new Error('Cloud sync is unavailable. Changes are saved on this device.');
  }

  const remote = new Map(body.records.map(record => [record.key, record]));
  const now = snapshot();
  const applied = new Map(now);
  const newerBaseline = new Map(base);
  const conflicts = new Set(body.conflicts);
  const backup: { key: string; value: SyncValue | null; at: string }[] = [];
  // Re-read local state after the request so an edit made while waiting survives.
  for (const key of new Set([...remote.keys(), ...base.keys(), ...now.keys(), ...before.keys()])) {
    if (unsentKeys.has(key)) continue;
    const incoming = remote.get(key);
    const incomingHash = fingerprint(incoming?.value);
    const beforeHash = fingerprint(before.get(key));
    const nowHash = fingerprint(now.get(key));
    const changedInFlight = beforeHash !== nowHash;
    const accepted = selectedKeys.has(key) && !conflicts.has(key);
    const acknowledgedRevision = (base.get(key)?.revision ?? 0) + 1;
    // If another device edited after our write, don't rebase a concurrent local edit onto unseen remote data.
    if (changedInFlight && !accepted) continue;
    if (changedInFlight && accepted && incoming && incoming.revision !== acknowledgedRevision) {
      newerBaseline.set(key, { hash: beforeHash, revision: acknowledgedRevision });
      continue;
    }
    if (incoming) {
      newerBaseline.set(key, { revision: incoming.revision, hash: incomingHash });
      if (!changedInFlight) {
        if (incoming.value) applied.set(key, incoming.value);
        else applied.delete(key);
      }
    } else if (!changedInFlight && base.has(key) && beforeHash === base.get(key)?.hash) {
      // Server omissions are not deletions (only explicit tombstones are).
      newerBaseline.delete(key);
    }
    if (conflicts.has(key) && beforeHash !== incomingHash) {
      backup.push({ key, value: before.get(key) ?? null, at: new Date().toISOString() });
    }
  }
  if (backup.length) {
    const prior = storage.get<typeof backup>(STORAGE_KEYS.SYNC_CONFLICTS, []);
    // Save rejected edits for recovery before replacing any local data.
    if (!storage.set(STORAGE_KEYS.SYNC_CONFLICTS, [...prior, ...backup], false)) {
      throw new Error('Could not save a conflict backup. Your local edit was kept.');
    }
  }
  const changed = [...new Set([...now.keys(), ...applied.keys()])].some(key => fingerprint(now.get(key)) !== fingerprint(applied.get(key)));
  if (changed) { writeLocal(applied); onUpdate?.(); }
  if (!storage.set(META, [...newerBaseline], false)) throw new Error('Storage is full; sync could not save its status.');
  const more = changes(snapshot(), newerBaseline);
  if (selectBatch(more).selected.length) again = true;
  if (oversized) notify('error', 'An item is too large for cloud sync and remains on this device.');
  else if (backup.length || storage.get<unknown[]>(STORAGE_KEYS.SYNC_CONFLICTS, []).length) {
    notify('error', 'A newer cloud edit won. Your other copy is saved in Export JSON.');
  } else notify('synced', 'Up to date across devices.');
}

async function run() {
  if (busy) { again = true; return; }
  busy = true;
  again = false;
  try {
    if ('locks' in navigator && navigator.locks) await navigator.locks.request('zenkurun-sync-v2', cycle);
    else await cycle();
  } catch (error) {
    notify(navigator.onLine ? 'error' : 'offline', error instanceof Error ? error.message : 'Sync paused; changes are saved locally.');
  } finally {
    busy = false;
    if (again && onUpdate) d1SyncService.scheduleAutoSync(100);
  }
}
export const d1SyncService = {
  subscribe(listener: SyncListener) {
    events.add(listener); listener(lastState, lastMessage);
    return () => { events.delete(listener); };
  },
  scheduleAutoSync(delay = 650) {
    if (!onUpdate) return;
    clearTimeout(timer);
    timer = setTimeout(() => { void run(); }, delay);
  },
  start(apply: () => void) {
    onUpdate = apply;
    const wake = () => { if (document.visibilityState !== 'hidden') this.scheduleAutoSync(0); };
    const offline = () => notify('offline', 'Offline. Changes are saved on this device.');
    const localChange = () => this.scheduleAutoSync();
    const tabChange = (event: StorageEvent) => {
      if (event.key && Object.values(fields).includes(event.key)) { apply(); localChange(); }
    };
    window.addEventListener('online', wake);
    window.addEventListener('offline', offline);
    window.addEventListener('focus', wake);
    window.addEventListener('zenkurun-local-change', localChange);
    window.addEventListener('storage', tabChange);
    document.addEventListener('visibilitychange', wake);
    const interval = setInterval(wake, 25_000);
    wake();
    return () => {
      onUpdate = undefined;
      clearTimeout(timer); clearInterval(interval);
      window.removeEventListener('online', wake);
      window.removeEventListener('offline', offline);
      window.removeEventListener('focus', wake);
      window.removeEventListener('zenkurun-local-change', localChange);
      window.removeEventListener('storage', tabChange);
      document.removeEventListener('visibilitychange', wake);
    };
  },
};
