import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import * as cloud from '../cloud/cloud';
import { useI18n } from '../i18n';
import { useToast } from './Toast';
import { IconBack, IconUser } from './icons';
import { siteUrl } from '../lib/share';
import { flag } from './Leaderboard';

const COUNTRIES = ('AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ ' +
  'DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ ' +
  'OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ ' +
  'UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW').split(' ');

function useRegionNames(lang: string) {
  const names = (() => { try { return new Intl.DisplayNames([lang], { type: 'region' }); } catch { return null; } })();
  return (c: string) => names?.of(c) ?? c;
}

export function Account({ session, syncedAt, onSync, onBack }: {
  session: Session | null; syncedAt: number | null; onSync: () => Promise<void>; onBack: () => void;
}) {
  const { t, lang } = useI18n();
  const A = t.account;
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [nick, setNick] = useState('');
  const [nickState, setNickState] = useState<'idle' | 'saved' | 'taken'>('idle');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [country, setCountryState] = useState('');
  const [hideCountry, setHideCountry] = useState(false);
  useEffect(() => {
    if (!session) return;
    cloud.getProfile().then((p) => {
      setNick(p.nickname ?? '');
      setHideCountry(p.country_hidden);
      // first visit: suggest the region of the browser language; saved only once the player confirms
      setCountryState(p.country ?? (navigator.language.split('-')[1]?.toUpperCase() ?? ''));
    }).catch(() => {});
  }, [session?.user.id]);
  const regionName = useRegionNames(lang);

  const run = async (f: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try { await f(); if (ok) toast(ok); } catch { toast(A.error); } finally { setBusy(false); }
  };
  const who = session?.user.email ?? (session?.user.user_metadata?.full_name as string | undefined) ?? '';
  const base = siteUrl();

  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" aria-label={t.common.back} onClick={onBack}><IconBack /></button>
        <div className="tb-title"><strong>{A.title}</strong></div>
      </header>
      <div className="page-body narrow">
        {!cloud.cloudEnabled ? (
          <div className="card empty-state"><span className="empty-icon"><IconUser /></span><p>{A.unavailable}</p></div>
        ) : !session ? (
          <section className="card account">
            <span className="empty-icon"><IconUser /></span>
            <h2>{A.guest}</h2>
            <p className="muted">{A.guestBody}</p>
            <div className="auth-btns">
              <button className="btn auth google" disabled={busy} onClick={() => run(() => cloud.signInOAuth('google'))}>
                <GoogleG /> {A.google}
              </button>
              {cloud.appleEnabled && (
                <button className="btn auth apple" disabled={busy} onClick={() => run(() => cloud.signInOAuth('apple'))}>
                  <AppleLogo /> {A.apple}
                </button>
              )}
              {cloud.emailEnabled && (
                <form className="code-row" onSubmit={(e) => { e.preventDefault(); void run(() => cloud.signInEmail(email.trim()), A.emailSent); }}>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={A.emailPlaceholder} aria-label={A.email} />
                  <button className="btn" type="submit" disabled={busy}>{A.email}</button>
                </form>
              )}
            </div>
            <p className="muted small">{A.age} <a href={`${base || './'}terms.html${lang === 'ko' ? '' : '#en'}`} target="_blank" rel="noreferrer">{t.settings.terms}</a> · <a href={`${base || './'}privacy.html${lang === 'ko' ? '' : '#en'}`} target="_blank" rel="noreferrer">{t.settings.privacy}</a></p>
          </section>
        ) : (
          <>
            <section className="card account">
              <span className="empty-icon on"><IconUser /></span>
              <h2>{A.signedIn(who)}</h2>
              <form className="nick" onSubmit={(e) => {
                e.preventDefault();
                const n = nick.trim().slice(0, 20);
                if (!n) return;
                void run(async () => { const r = await cloud.setNickname(session.user.id, n); if (r === 'error') throw new Error(); setNickState(r === 'ok' ? 'saved' : 'taken'); });
              }}>
                <label htmlFor="nick">{A.nickname}</label>
                <div className="code-row">
                  <input id="nick" value={nick} maxLength={20} onChange={(e) => { setNick(e.target.value); setNickState('idle'); }} />
                  <button className="btn" type="submit" disabled={busy || !nick.trim()}>{nickState === 'saved' ? A.saved : A.save}</button>
                </div>
                {nickState === 'taken' && <p className="muted err">{A.nicknameTaken}</p>}
              </form>
              <div className="nick">
                <label htmlFor="country">{A.country}</label>
                <select id="country" className="select" value={country} disabled={busy}
                  onChange={(e) => { const c = e.target.value; setCountryState(c); void run(() => cloud.setCountry(session.user.id, c || null, hideCountry), A.saved); }}>
                  <option value="">{A.countryNone}</option>
                  {COUNTRIES.map((c) => <option key={c} value={c}>{flag(c)} {regionName(c)}</option>)}
                </select>
                <label className="check">
                  <input type="checkbox" checked={hideCountry} disabled={busy}
                    onChange={(e) => { const h = e.target.checked; setHideCountry(h); void run(() => cloud.setCountry(session.user.id, country || null, h), A.saved); }} />
                  {A.countryHide}
                </label>
              </div>
              <div className="row-split">
                <span className="muted">{busy ? A.syncing : syncedAt ? A.synced(new Date(syncedAt).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })) : ''}</span>
                <button className="btn sm" disabled={busy} onClick={() => run(onSync)}>{A.syncNow}</button>
              </div>
            </section>
            <section className="card account-danger">
              <button className="btn" disabled={busy} onClick={() => run(() => cloud.signOut())}>{A.signOut}</button>
              <button className="btn ghost danger" disabled={busy} onClick={() => setConfirmDelete(true)}>{A.delete}</button>
            </section>
          </>
        )}
      </div>
      {confirmDelete && (
        <div className="scrim" onClick={() => setConfirmDelete(false)}>
          <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="del-title" onClick={(e) => e.stopPropagation()}>
            <h3 id="del-title">{A.deleteTitle}</h3>
            <p>{A.deleteBody}</p>
            <div className="row-end">
              <button className="btn" onClick={() => setConfirmDelete(false)}>{t.common.cancel}</button>
              <button className="btn danger-fill" disabled={busy} onClick={() => { setConfirmDelete(false); void run(() => cloud.deleteAccount(), A.deleted); }}>{A.deleteConfirm}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
function AppleLogo() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.5 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.6-1-2.6-4.2zM13.9 5c.7-.8 1.1-1.9 1-3-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.2-.6 2.9-1.4z" />
    </svg>
  );
}
