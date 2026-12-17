// Optional cloud features (accounts, sync, world rankings) on Supabase's free tier.
// Everything is a no-op unless VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set at build time.
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { env, isNative } from '../platform';

export const cloudEnabled = !!(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY);
export const NATIVE_REDIRECT = 'app.hapsudoku://auth';
export const appleEnabled = env.VITE_AUTH_APPLE !== '0';
export const emailEnabled = env.VITE_AUTH_EMAIL === '1';

let clientP: Promise<SupabaseClient> | null = null;
function sb(): Promise<SupabaseClient> {
  if (!cloudEnabled) return Promise.reject(new Error('cloud disabled'));
  clientP ??= import('@supabase/supabase-js').then(({ createClient }) => {
    const storage = {
      getItem: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
      setItem: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
      removeItem: (k: string) => { try { localStorage.removeItem(k); } catch { /* ignore */ } },
    };
    return createClient(env.VITE_SUPABASE_URL!, env.VITE_SUPABASE_ANON_KEY!, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: !isNative, storage },
    });
  });
  return clientP;
}

export async function getSession(): Promise<Session | null> {
  if (!cloudEnabled) return null;
  const { data } = await (await sb()).auth.getSession();
  return data.session;
}

export function onAuth(cb: (s: Session | null) => void): () => void {
  if (!cloudEnabled) return () => {};
  let unsub = () => {};
  sb().then((c) => { unsub = c.auth.onAuthStateChange((_e, s) => cb(s)).data.subscription.unsubscribe; });
  return () => unsub();
}

/** Native apps: finish OAuth when the system browser redirects back into the app. */
export async function listenDeepLinks() {
  if (!cloudEnabled || !isNative) return;
  const [{ App }, { Browser }] = await Promise.all([import('@capacitor/app'), import('@capacitor/browser')]);
  App.addListener('appUrlOpen', async ({ url }) => {
    if (!url.startsWith(NATIVE_REDIRECT)) return;
    const code = new URL(url.replace(NATIVE_REDIRECT, 'https://x/auth')).searchParams.get('code');
    if (code) await (await sb()).auth.exchangeCodeForSession(code);
    try { await Browser.close(); } catch { /* already closed */ }
  });
}

export async function signInOAuth(provider: 'google' | 'apple') {
  const c = await sb();
  if (isNative) {
    // Google refuses OAuth inside embedded WebViews, so use the system browser and deep-link back.
    const { data, error } = await c.auth.signInWithOAuth({ provider, options: { redirectTo: NATIVE_REDIRECT, skipBrowserRedirect: true } });
    if (error || !data.url) throw error ?? new Error('no url');
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url: data.url });
    return;
  }
  const { error } = await c.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } });
  if (error) throw error;
}

export async function signInEmail(email: string) {
  const { error } = await (await sb()).auth.signInWithOtp({ email, options: { emailRedirectTo: isNative ? NATIVE_REDIRECT : location.origin + location.pathname } });
  if (error) throw error;
}

export async function signOut() { await (await sb()).auth.signOut(); }

export async function deleteAccount() {
  const c = await sb();
  const { error } = await c.rpc('delete_account');
  if (error) throw error;
  await c.auth.signOut();
}

export async function getNickname(): Promise<string | null> {
  const c = await sb();
  const { data } = await c.from('profiles').select('nickname').maybeSingle();
  return (data?.nickname as string) ?? null;
}

/** Returns 'taken' when the nickname is already used. */
export async function setNickname(uid: string, nickname: string): Promise<'ok' | 'taken' | 'error'> {
  const { error } = await (await sb()).from('profiles').upsert({ id: uid, nickname });
  if (!error) return 'ok';
  return error.code === '23505' ? 'taken' : 'error';
}

export async function pullState<T>(): Promise<T | null> {
  const { data } = await (await sb()).from('user_state').select('data').maybeSingle();
  return (data?.data as T) ?? null;
}
export async function pushState(uid: string, data: unknown) {
  const { error } = await (await sb()).from('user_state').upsert({ user_id: uid, data, updated_at: new Date().toISOString() });
  if (error) throw error;
}

// ---------------------------------------------------------------- world rankings (0002_rankings.sql)
export const rankDemo = !cloudEnabled && env.VITE_RANK_DEMO === '1';
export const rankingsOn = cloudEnabled || rankDemo;

/** Server-side start time for a ranked attempt (signed-in players only). */
export async function startRun(pid: string) {
  await (await sb()).rpc('start_run', { p: pid });
}

export type SubmitResult =
  | { status: 'ok'; rank: number; total: number; first: boolean; best: number; improved: boolean; points: number; pending: boolean }
  | { status: 'guest' | 'nostart' | 'flagged' | 'hints' | 'limited' | 'unconfirmed' };

export async function submitRun(pid: string, ms: number, hints: number, mistakes: number, solution: number[]): Promise<SubmitResult> {
  const { solutionHash } = await import('./hash');
  const { data, error } = await (await sb()).rpc('submit_run', { p: pid, ms: Math.round(ms), h: hints, m: mistakes, hash: await solutionHash(solution) });
  if (error) throw error;
  return data as SubmitResult;
}

/** Where a time would rank (for guests). */
export async function rankFor(pid: string, ms: number): Promise<{ rank: number; total: number }> {
  if (rankDemo) return demoRank(pid, ms);
  const { data, error } = await (await sb()).rpc('rank_for', { p: pid, ms: Math.round(ms) });
  if (error) throw error;
  const row = (data as { rank: number; total: number }[])[0];
  return { rank: Number(row.rank), total: Number(row.total) };
}

export interface PuzzleRow { rank: number; nickname: string; country: string | null; time_ms: number; first_try: boolean; is_me: boolean; total: number }
export interface PlayerRow { rank: number; nickname: string; country: string | null; points: number; solves: number; is_me: boolean; total: number }

const cache = new Map<string, { at: number; rows: unknown[] }>();
async function cached<T>(key: string, load: () => Promise<T[]>, force = false): Promise<T[]> {
  const hit = cache.get(key);
  if (!force && hit && Date.now() - hit.at < 60_000) return hit.rows as T[];
  const rows = await load();
  cache.set(key, { at: Date.now(), rows });
  return rows;
}
export function invalidateBoards() { cache.clear(); }

export async function puzzleBoard(pid: string, force = false): Promise<PuzzleRow[]> {
  if (rankDemo) return demoPuzzle(pid);
  return cached('p:' + pid, async () => {
    const { data, error } = await (await sb()).rpc('puzzle_board', { p: pid });
    if (error) throw error;
    return ((data ?? []) as PuzzleRow[]).map((r) => ({ ...r, rank: Number(r.rank), total: Number(r.total) }));
  }, force);
}

export async function globalBoard(period: 'week' | 'all', force = false): Promise<PlayerRow[]> {
  if (rankDemo) return demoGlobal(period);
  return cached('g:' + period, async () => {
    const { data, error } = await (await sb()).rpc('global_board', { period });
    if (error) throw error;
    return ((data ?? []) as PlayerRow[]).map((r) => ({ ...r, rank: Number(r.rank), total: Number(r.total) }));
  }, force);
}

export async function getProfile(): Promise<{ nickname: string | null; country: string | null; country_hidden: boolean }> {
  const c = await sb();
  const { data } = await c.from('profiles').select('nickname, country, country_hidden').maybeSingle();
  return { nickname: (data?.nickname as string) ?? null, country: (data?.country as string) ?? null, country_hidden: !!data?.country_hidden };
}

export async function setCountry(uid: string, country: string | null, hidden: boolean) {
  const { error } = await (await sb()).from('profiles').upsert({ id: uid, country, country_hidden: hidden });
  if (error) throw error;
}

// ---- preview data (VITE_RANK_DEMO=1 builds without a server): clearly labelled in the UI
const DEMO_NAMES = ['minji', 'Kenta_T', 'sudokulover', 'Ana R.', 'Lukas', 'haneul', 'Chloé', 'yuki.s', 'Mateo', 'jiwoo', 'Sam', 'Emma K.'];
const DEMO_CC = ['KR', 'JP', 'US', 'ES', 'DE', 'KR', 'FR', 'JP', 'MX', 'KR', 'GB', 'CA'];
function seeded(s: string) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296); }
function demoTimes(pid: string) {
  const lvl = Number(pid[0] === 'S' ? pid[3] : pid[0] === 'L' ? pid[1] : 3) || 3;
  const rnd = seeded(pid);
  return DEMO_NAMES.map(() => Math.round((120 + lvl * 140) * (0.6 + rnd() * 1.4)) * 1000).sort((a, b) => a - b);
}
function demoPuzzle(pid: string): PuzzleRow[] {
  const t = demoTimes(pid);
  return t.map((ms, i) => ({ rank: i + 1, nickname: DEMO_NAMES[i], country: DEMO_CC[i], time_ms: ms, first_try: i % 3 !== 1, is_me: false, total: t.length }));
}
function demoRank(pid: string, ms: number) {
  const t = demoTimes(pid);
  return { rank: 1 + t.filter((x) => x < ms).length, total: t.length + 1 };
}
function demoGlobal(period: 'week' | 'all'): PlayerRow[] {
  const rnd = seeded(period);
  const k = period === 'week' ? 1 : 9;
  return DEMO_NAMES.map((n, i) => ({ n, c: DEMO_CC[i], p: Math.round((60 + rnd() * 400) * k) }))
    .sort((a, b) => b.p - a.p)
    .map((r, i) => ({ rank: i + 1, nickname: r.n, country: r.c, points: r.p, solves: Math.round(r.p / 30), is_me: false, total: DEMO_NAMES.length }));
}
