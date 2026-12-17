// Share text via the native share sheet, the Web Share API, or the clipboard (in that order).
import { isNative, env } from '../platform';

export function siteUrl(): string {
  if (env.VITE_SITE_URL) return env.VITE_SITE_URL.replace(/\/$/, '') + '/';
  try { if (!isNative && location.protocol.startsWith('http')) return location.origin + location.pathname; } catch { /* sandboxed */ }
  return '';
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

/** Returns 'shared' when a share sheet handled it, 'copied' when copied to the clipboard, or 'failed'. */
export async function shareText(text: string, url?: string): Promise<'shared' | 'copied' | 'failed'> {
  const full = url ? `${text}\n${url}` : text;
  if (isNative) {
    try { const { Share } = await import('@capacitor/share'); await Share.share({ text, url }); return 'shared'; } catch { /* fall through */ }
  } else if (typeof navigator !== 'undefined' && navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text, url }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'shared'; }
  }
  return (await copyText(full)) ? 'copied' : 'failed';
}
