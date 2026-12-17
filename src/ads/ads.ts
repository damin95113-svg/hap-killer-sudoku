// Ad layer: one interface, three implementations.
//  - native app: AdMob (UMP consent + iOS ATT), rewarded + interstitial + bottom banner
//  - web: Google H5 Games Ads (adBreak) when VITE_ADSENSE_CLIENT is set; consent via AdSense Privacy & Messaging
//  - otherwise (preview/dev): no real ads; rewarded resolves after a short simulated break
import { isNative, platform, env } from '../platform';
import { load, save } from '../state/storage';

export interface AdState { lastInterstitial: number; lastRewarded: number; wins: number; removed: boolean }
const st: AdState = { lastInterstitial: 0, lastRewarded: 0, wins: 0, removed: false, ...load<Partial<AdState>>('ads', {}) };
const persist = () => save('ads', st);

export const adsRemoved = () => st.removed;
export function setAdsRemoved(v: boolean) { st.removed = v; persist(); if (v) void banner(false); }
export function noteWin() { st.wins++; persist(); }

type Kind = 'admob' | 'h5' | 'none';
const kind: Kind = isNative && env.VITE_ADMOB_REWARDED_ANDROID ? 'admob' : !isNative && env.VITE_ADSENSE_CLIENT ? 'h5' : 'none';
export const adKind = kind;

const ids = () => ({
  rewarded: platform === 'ios' ? env.VITE_ADMOB_REWARDED_IOS : env.VITE_ADMOB_REWARDED_ANDROID,
  interstitial: platform === 'ios' ? env.VITE_ADMOB_INTERSTITIAL_IOS : env.VITE_ADMOB_INTERSTITIAL_ANDROID,
  banner: platform === 'ios' ? env.VITE_ADMOB_BANNER_IOS : env.VITE_ADMOB_BANNER_ANDROID,
});
const testing = env.VITE_ADS_TEST === '1';

// ---------------------------------------------------------------- init
let ready: Promise<void> | null = null;
type AdBreak = (o: Record<string, unknown>) => void;
declare global { interface Window { adsbygoogle?: unknown[]; adBreak?: AdBreak; adConfig?: (o: Record<string, unknown>) => void } }

export function initAds(): Promise<void> {
  if (ready) return ready;
  ready = (async () => {
    if (kind === 'admob') {
      const { AdMob, AdmobConsentStatus } = await import('@capacitor-community/admob');
      await AdMob.initialize({ initializeForTesting: testing });
      try {
        if (platform === 'ios') {
          const s = await AdMob.trackingAuthorizationStatus();
          if (s.status === 'notDetermined') await AdMob.requestTrackingAuthorization();
        }
        const info = await AdMob.requestConsentInfo();
        if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) await AdMob.showConsentForm();
      } catch { /* consent UI unavailable: AdMob serves non-personalised/limited ads */ }
    } else if (kind === 'h5') {
      await new Promise<void>((resolve) => {
        const s = document.createElement('script');
        s.async = true;
        s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${env.VITE_ADSENSE_CLIENT}`;
        s.crossOrigin = 'anonymous';
        s.dataset.adFrequencyHint = '120s';
        if (testing) s.dataset.adbreakTest = 'on';
        s.onload = s.onerror = () => resolve();
        document.head.appendChild(s);
        window.adsbygoogle = window.adsbygoogle || [];
        window.adBreak = window.adConfig = function (o: Record<string, unknown>) { window.adsbygoogle!.push(o); };
        window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
      });
    }
  })().catch(() => {});
  return ready;
}

// ---------------------------------------------------------------- rewarded
/** Resolves true when the reward should be granted (also when no ad could be shown, so players are never stuck). */
export async function rewarded(onPreview?: () => Promise<void>): Promise<boolean> {
  await initAds();
  st.lastRewarded = Date.now(); persist();
  if (kind === 'admob') {
    try {
      const { AdMob } = await import('@capacitor-community/admob');
      await AdMob.prepareRewardVideoAd({ adId: ids().rewarded!, isTesting: testing });
      const r = await AdMob.showRewardVideoAd();
      return !!r;
    } catch { return true; }
  }
  if (kind === 'h5' && window.adBreak) {
    return new Promise((resolve) => {
      let granted = false;
      window.adBreak!({
        type: 'reward', name: 'hint-pack',
        beforeReward: (show: () => void) => show(),
        adViewed: () => { granted = true; },
        adDismissed: () => { granted = false; },
        adBreakDone: (p: { breakStatus: string }) => resolve(granted || p.breakStatus !== 'viewed' && p.breakStatus !== 'dismissed'),
      });
    });
  }
  await onPreview?.();
  return true;
}

// ---------------------------------------------------------------- interstitial (only between puzzles)
const MIN_GAP = 8 * 60 * 1000, REWARD_QUIET = 5 * 60 * 1000;
export async function interstitialAfterWin(): Promise<void> {
  if (st.removed || st.wins < 3) return;
  const now = Date.now();
  if (now - st.lastInterstitial < MIN_GAP || now - st.lastRewarded < REWARD_QUIET) return;
  await initAds();
  st.lastInterstitial = now; persist();
  try {
    if (kind === 'admob') {
      const { AdMob } = await import('@capacitor-community/admob');
      await AdMob.prepareInterstitial({ adId: ids().interstitial!, isTesting: testing });
      await AdMob.showInterstitial();
    } else if (kind === 'h5' && window.adBreak) {
      await new Promise<void>((resolve) => window.adBreak!({ type: 'next', name: 'after-win', adBreakDone: () => resolve() }));
    }
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------- banner (app only, away from the number pad)
let bannerShown = false;
export async function banner(show: boolean): Promise<void> {
  if (kind !== 'admob') return;
  if (show && (st.removed || bannerShown)) return;
  try {
    const { AdMob, BannerAdSize, BannerAdPosition, BannerAdPluginEvents } = await import('@capacitor-community/admob');
    if (show) {
      await initAds();
      await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (s: { height: number }) =>
        document.documentElement.style.setProperty('--banner-h', `${s.height}px`));
      await AdMob.showBanner({ adId: ids().banner!, adSize: BannerAdSize.ADAPTIVE_BANNER, position: BannerAdPosition.TOP_CENTER, margin: 0, isTesting: testing });
      bannerShown = true;
      document.documentElement.classList.add('has-banner');
    } else if (bannerShown) {
      await AdMob.removeBanner();
      bannerShown = false;
      document.documentElement.classList.remove('has-banner');
    }
  } catch { /* ignore */ }
}

export async function privacyOptions(): Promise<boolean> {
  if (kind !== 'admob') return false;
  try { const { AdMob } = await import('@capacitor-community/admob'); await AdMob.showPrivacyOptionsForm(); return true; } catch { return false; }
}
