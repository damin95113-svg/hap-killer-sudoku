// Optional cloud features (accounts, sync, daily leaderboard) on Supabase's free tier.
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

export async function startDaily(day: string, level: number) {
  await (await sb()).rpc('start_daily', { d: day, lvl: level });
}
export async function submitDaily(day: string, ms: number, hints: number, mistakes: number) {
  await (await sb()).rpc('submit_daily', { d: day, ms: Math.round(ms), h: hints, m: mistakes });
}

export interface BoardRow { rank: number; nickname: string; time_ms: number; is_me: boolean }
export async function leaderboard(day: string): Promise<BoardRow[]> {
  const { data, error } = await (await sb()).rpc('daily_leaderboard', { d: day });
  if (error) throw error;
  return (data ?? []) as BoardRow[];
}
