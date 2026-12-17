import { Capacitor } from '@capacitor/core';
export const isNative = (() => { try { return Capacitor.isNativePlatform(); } catch { return false; } })();
export const platform: 'ios' | 'android' | 'web' = (() => { try { return Capacitor.getPlatform() as 'ios' | 'android' | 'web'; } catch { return 'web'; } })();
export const env = import.meta.env as Record<string, string | undefined>;
