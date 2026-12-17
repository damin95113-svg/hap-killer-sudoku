// localStorage with an in-memory fallback (sandboxed frames may throw).
const mem = new Map<string, string>();
const PREFIX = 'hap.v1.';
export function load<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try { raw = localStorage.getItem(PREFIX + key); } catch { raw = mem.get(key) ?? null; }
  if (raw == null) raw = mem.get(key) ?? null;
  if (raw == null) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}
export function save(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  mem.set(key, raw);
  try { localStorage.setItem(PREFIX + key, raw); } catch { /* memory only */ }
}
export function remove(key: string) {
  mem.delete(key);
  try { localStorage.removeItem(PREFIX + key); } catch { /* ignore */ }
}
