// "Remove ads" one-time purchase via RevenueCat (native apps only).
import { isNative, platform, env } from '../platform';
import { setAdsRemoved } from './ads';

const ENTITLEMENT = 'no_ads';
const key = () => (platform === 'ios' ? env.VITE_REVENUECAT_IOS : env.VITE_REVENUECAT_ANDROID);
export const iapAvailable = isNative && !!key();
let configured: Promise<void> | null = null;

async function rc() {
  const { Purchases } = await import('@revenuecat/purchases-capacitor');
  if (!configured) configured = Purchases.configure({ apiKey: key()! });
  await configured;
  return Purchases;
}

export async function refreshEntitlement(appUserId?: string) {
  if (!iapAvailable) return;
  try {
    const P = await rc();
    if (appUserId) await P.logIn({ appUserID: appUserId });
    const { customerInfo } = await P.getCustomerInfo();
    setAdsRemoved(!!customerInfo.entitlements.active[ENTITLEMENT]);
  } catch { /* offline */ }
}

export async function buyRemoveAds(): Promise<boolean> {
  if (!iapAvailable) return false;
  const P = await rc();
  const off = await P.getOfferings();
  const pkg = off.current?.availablePackages[0];
  if (!pkg) return false;
  const r = await P.purchasePackage({ aPackage: pkg });
  const ok = !!r.customerInfo.entitlements.active[ENTITLEMENT];
  setAdsRemoved(ok);
  return ok;
}

export async function restorePurchases(): Promise<boolean> {
  if (!iapAvailable) return false;
  const P = await rc();
  const r = await P.restorePurchases();
  const ok = !!r.customerInfo.entitlements.active[ENTITLEMENT];
  setAdsRemoved(ok);
  return ok;
}
