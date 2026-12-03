// Recovery is keyed by date and the weekly plan and goal are singletons.
export type SyncValue = Record<string, unknown>;
export type SyncRecord = { key: string; value: SyncValue | null; revision: number };
export type SyncChange = { key: string; value: SyncValue | null; base: number };
export const SYNC_COLLECTIONS = ['activities', 'recovery', 'shoes', 'weeklyPlan', 'goalSettings'] as const;
export type Collection = typeof SYNC_COLLECTIONS[number];
export function recordKey(kind: Collection, value: SyncValue): string | null {
  if (kind === 'weeklyPlan' || kind === 'goalSettings') return kind;
  const id = kind === 'recovery' ? value.date : value.id;
  return typeof id === 'string' && id.length > 0 && id.length <= 150 ? `${kind}:${id}` : null;
}
export function allowedKey(key: string): boolean {
  return key === 'weeklyPlan' || key === 'goalSettings' || /^(activities|recovery|shoes):[^\r\n]{1,150}$/.test(key);
}
export function fingerprint(value: SyncValue | null | undefined): string {
  if (value == null) return '';
  const ordered = (input: unknown): unknown => Array.isArray(input) ? input.map(ordered) :
    input !== null && typeof input === 'object'
      ? Object.fromEntries(Object.entries(input).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => [k, ordered(v)]))
      : input;
  const str = JSON.stringify(ordered(value));
  let a = 2166136261, b = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    a = Math.imul(a ^ str.charCodeAt(i), 16777619);
    b = Math.imul(b ^ str.charCodeAt(i), 2246822519);
  }
  return `${str.length}:${a >>> 0}:${b >>> 0}`;
}
