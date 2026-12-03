import { allowedKey, recordKey, type Collection, type SyncChange, type SyncRecord } from '../sync/protocol';
import { hasSyncAccess, type SyncAccessEnv } from './syncAccess';
import { legacyRecords } from './legacySync';

type Result<T = unknown> = { results?: T[]; meta?: { changes: number } };
interface Statement {
  bind(...args: unknown[]): Statement;
  all<T = unknown>(): Promise<Result<T>>;
  first<T = unknown>(): Promise<T | null>;
  run(): Promise<Result>;
}
export interface SyncDatabase {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<Result[]>;
}
export interface SyncEnv extends SyncAccessEnv { DB?: SyncDatabase }

const INIT = '__legacy_import_finished__';
const LIMIT = 1_600_000;
const MAX_CHANGES = 30;
function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}

async function seed(db: SyncDatabase) {
  await db.prepare('CREATE TABLE IF NOT EXISTS zenkurun_sync_records (key TEXT PRIMARY KEY, revision INTEGER NOT NULL, body TEXT)').run();
  if (await db.prepare('SELECT key FROM zenkurun_sync_records WHERE key = ?').bind(INIT).first()) return;
  const existing = await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all<{name: string}>();
  const names = new Set(existing.results?.map(row => row.name));
  const rows = async (name: string) => names.has(name) ? (await db.prepare(`SELECT * FROM ${name}`).all()).results ?? [] : [];
  const [activities, recovery, shoes, plans] = await Promise.all([
    rows('activities'), rows('recovery_checkins'), rows('running_shoes'),
    names.has('weekly_plans')
      ? db.prepare('SELECT * FROM weekly_plans ORDER BY week_start_date DESC, updated_at DESC LIMIT 1').all().then(r => r.results ?? [])
      : [],
  ]);
  const legacy = legacyRecords({ activities, recovery, shoes, weeklyPlan: plans[0] });
  // Seed in bounded JSON chunks. Inserts are idempotent, so simultaneous first requests
  // or an interrupted migration cannot overwrite an existing revision.
  const insert = db.prepare(`
    INSERT OR IGNORE INTO zenkurun_sync_records (key, revision, body)
    SELECT json_extract(value, '$[0]'), 1, json_extract(value, '$[1]')
    FROM json_each(?)
  `);
  const encoder = new TextEncoder();
  let batch: string[] = [];
  let bytes = 2;
  for (const row of legacy) {
    const entry = JSON.stringify(row);
    const size = encoder.encode(entry).byteLength + 1;
    if (batch.length && bytes + size > 1_500_000) {
      await insert.bind(`[${batch.join(',')}]`).run();
      batch = []; bytes = 2;
    }
    batch.push(entry); bytes += size;
  }
  if (batch.length) await insert.bind(`[${batch.join(',')}]`).run();
  await db.prepare('INSERT OR IGNORE INTO zenkurun_sync_records (key, revision, body) VALUES (?, 1, NULL)').bind(INIT).run();
}
async function readRecords(db: SyncDatabase): Promise<SyncRecord[]> {
  const result = await db.prepare('SELECT key, revision, body FROM zenkurun_sync_records WHERE key <> ?').bind(INIT)
    .all<{ key: string; revision: number; body: string | null }>();
  return (result.results ?? []).map(r => ({ key: r.key, revision: r.revision, value: r.body === null ? null : JSON.parse(r.body) }));
}
function validChange(change: unknown): change is SyncChange {
  if (!change || typeof change !== 'object') return false;
  const { key, base, value } = change as SyncChange;
  if (typeof key !== 'string' || !allowedKey(key) || !Number.isSafeInteger(base) || base < 0) return false;
  if (value === null) return base > 0;
  if (typeof value !== 'object' || !value || Array.isArray(value)) return false;
  return recordKey(key.split(':')[0] as Collection, value) === key;
}
async function readBatch(request: Request): Promise<SyncChange[] | null> {
  try {
    const reader = request.body?.getReader();
    if (!reader) return null;
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let bytes = 0, text = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > LIMIT) { await reader.cancel(); return null; }
      text += decoder.decode(value, { stream: true });
    }
    const parsed: unknown = JSON.parse(text + decoder.decode());
    if (!Array.isArray(parsed) || parsed.length < 1 || parsed.length > MAX_CHANGES || !parsed.every(validChange)) return null;
    if (new Set(parsed.map(c => c.key)).size !== parsed.length) return null;
    return parsed;
  } catch { return null; }
}
export async function handleSync(request: Request, env: SyncEnv): Promise<Response> {
  if (!(await hasSyncAccess(request, env))) return reply({ error: 'Private cloud sync is unavailable. Changes stay on this device.' }, 403);
  if (request.method !== 'GET' && request.method !== 'POST') return reply({ error: 'Method not allowed.' }, 405);
  if (!env.DB) return reply({ error: 'Cloud sync is not configured.' }, 503);
  const db = env.DB;

  let changes: SyncChange[] | null = null;
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== new URL(request.url).origin ||
        !request.headers.get('Content-Type')?.startsWith('application/json')) {
      return reply({ error: 'Invalid sync request.' }, 403);
    }
    changes = await readBatch(request);
    if (!changes) return reply({ error: 'Invalid sync changes.' }, 400);
  }
  try {
    await seed(db);
    let conflicts: string[] = [];
    if (changes) {
      const results = await db.batch(changes.map(({ key, value, base }) => {
        // Compare-and-set each record, including deletion tombstones. A stale browser cannot replace a newer record.
        const body = value === null ? null : JSON.stringify(value);
        return base === 0
          ? db.prepare('INSERT OR IGNORE INTO zenkurun_sync_records (key, revision, body) VALUES (?, 1, ?)').bind(key, body)
          : db.prepare('UPDATE zenkurun_sync_records SET body = ?, revision = revision + 1 WHERE key = ? AND revision = ?').bind(body, key, base);
      }));
      conflicts = changes.filter((_, i) => results[i].meta?.changes !== 1).map(c => c.key);
    }
    return reply({ version: 2, records: await readRecords(db), conflicts });
  } catch (error) {
    console.error('ZenkuRun sync request failed', error);
    return reply({ error: 'Could not sync right now. Changes stay on this device.' }, 503);
  }
}
