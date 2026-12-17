import { useState } from 'react';
import type { Settings } from '../state/game';
import { IconClose } from './icons';
import { LANGS, useI18n, type Lang } from '../i18n';
import { resetTuts } from '../state/prefs';
import { adKind, adsRemoved, privacyOptions } from '../ads/ads';
import { buyRemoveAds, iapAvailable, restorePurchases } from '../ads/iap';
import { siteUrl } from '../lib/share';
import { useToast } from './Toast';

declare const __APP_VERSION__: string;

export function SettingsSheet({ s, onChange, onClose, onReplayTutorials }: {
  s: Settings; onChange: (s: Settings) => void; onClose: () => void; onReplayTutorials: () => void;
}) {
  const { t, lang, setLang } = useI18n();
  const S = t.settings;
  const toast = useToast();
  const [removed, setRemoved] = useState(adsRemoved());
  const rows: { key: keyof Settings; label: string; desc: string }[] = [
    { key: 'mistakeCheck', label: S.mistakeCheck, desc: S.mistakeCheckD },
    { key: 'autoClean', label: S.autoClean, desc: S.autoCleanD },
    { key: 'highlightPeers', label: S.highlightPeers, desc: S.highlightPeersD },
    { key: 'highlightSame', label: S.highlightSame, desc: S.highlightSameD },
    { key: 'showTimer', label: S.showTimer, desc: '' },
  ];
  const base = siteUrl();
  const legal = (page: string) => `${base || './'}${page}.html${lang === 'ko' ? '' : '#en'}`;
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog sheet" role="dialog" aria-modal="true" aria-labelledby="set-title" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head"><h3 id="set-title">{S.title}</h3><button className="icon-btn" aria-label={t.common.close} onClick={onClose}><IconClose /></button></header>
        <div className="set-row">
          <div><strong>{S.language}</strong></div>
          <select className="select" value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label={S.language}>
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </div>
        <div className="set-row">
          <div><strong>{S.theme}</strong></div>
          <div className="seg">
            {(['system', 'light', 'dark'] as const).map((th) => (
              <button key={th} className={s.theme === th ? 'on' : ''} onClick={() => onChange({ ...s, theme: th })}>
                {th === 'system' ? S.themeAuto : th === 'light' ? S.themeLight : S.themeDark}
              </button>
            ))}
          </div>
        </div>
        {rows.map((r) => (
          <label key={r.key} className="set-row">
            <div><strong>{r.label}</strong>{r.desc && <small>{r.desc}</small>}</div>
            <input type="checkbox" className="switch" checked={Boolean(s[r.key])} onChange={(e) => onChange({ ...s, [r.key]: e.target.checked })} />
          </label>
        ))}
        <div className="set-row">
          <div><strong>{S.tutorials}</strong></div>
          <button className="btn sm" onClick={() => { resetTuts(); toast(S.tutorialsDone); onReplayTutorials(); }}>{t.common.ok}</button>
        </div>
        {iapAvailable && (
          <div className="set-row">
            <div><strong>{S.removeAds}</strong><small>{removed ? S.adsRemoved : S.removeAdsD}</small></div>
            <div className="btn-col">
              {!removed && <button className="btn sm primary" onClick={async () => { try { const ok = await buyRemoveAds(); setRemoved(ok); if (ok) toast(S.adsRemoved); } catch { /* cancelled */ } }}>{S.removeAds}</button>}
              <button className="btn sm ghost" onClick={async () => { try { const ok = await restorePurchases(); setRemoved(ok); if (ok) toast(S.adsRemoved); } catch { toast(t.account.error); } }}>{S.restore}</button>
            </div>
          </div>
        )}
        {adKind === 'admob' && (
          <div className="set-row">
            <div><strong>{S.privacyChoices}</strong></div>
            <button className="btn sm" onClick={() => void privacyOptions()}>{t.common.ok}</button>
          </div>
        )}
        <div className="set-links">
          <a href={legal('privacy')} target="_blank" rel="noreferrer">{S.privacy}</a>
          <a href={legal('terms')} target="_blank" rel="noreferrer">{S.terms}</a>
          <span className="muted">{S.version} {__APP_VERSION__}</span>
        </div>
      </div>
    </div>
  );
}
