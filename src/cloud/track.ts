// Visit counter for the owner's /stats/ page (see supabase/migrations/0004_analytics.sql).
// No cookies and no IP: a random id in localStorage, the page, where the visit came from,
// language, time zone and device type. Plain fetch so it never loads the Supabase client.
import { env, isNative } from '../platform';

const URL_ = env.VITE_SUPABASE_URL?.replace(/\/$/, '');
const KEY = env.VITE_SUPABASE_ANON_KEY;

function ls(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } }

function visitor(): string | null {
  if (!URL_ || !KEY || ls('hap.notrack')) return null;
  let v = ls('hap.vid');
  if (!v) {
    v = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    try { localStorage.setItem('hap.vid', v); } catch { return null; }
  }
  return v;
}

function source(): string {
  try {
    const kept = sessionStorage.getItem('hap.ref');
    if (kept !== null) return kept;
    const q = new URLSearchParams(location.search);
    let r = q.get('ref') || q.get('utm_source') || '';
    if (!r && document.referrer) {
      const h = new URL(document.referrer).hostname;
      if (h !== location.hostname) r = h.replace(/^www\./, '');
    }
    sessionStorage.setItem('hap.ref', r);
    return r;
  } catch { return ''; }
}

function send(kind: 'view' | 'start' | 'win', info?: string) {
  const v = visitor();
  if (!v) return;
  const body = {
    v, k: kind, p: isNative ? 'app' : location.pathname, r: source(), l: document.documentElement.lang || navigator.language,
    z: Intl.DateTimeFormat().resolvedOptions().timeZone, d: isNative ? 'n' : matchMedia('(pointer:coarse)').matches ? 'm' : 'd', i: info,
  };
  fetch(`${URL_}/rest/v1/rpc/track`, {
    method: 'POST', keepalive: true,
    headers: { 'Content-Type': 'application/json', apikey: KEY!, Authorization: `Bearer ${KEY}` },
    body: JSON.stringify(body),
  }).catch(() => {});
}

/** L3, D5, S2: which kind of puzzle and how hard. */
const tag = (pid: string, level: number) => (pid.startsWith('D-') ? 'D' : pid.startsWith('S-') ? 'S' : 'L') + level;

export const trackView = () => send('view');
export const trackStart = (pid: string, level: number) => send('start', tag(pid, level));
export const trackWin = (pid: string, level: number) => send('win', tag(pid, level));
