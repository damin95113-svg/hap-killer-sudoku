import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { cloudEnabled, leaderboard, type BoardRow } from '../cloud/cloud';
import { fmtTime } from '../state/records';
import { useI18n } from '../i18n';
import { IconBack, IconTrophy } from './icons';

export function Leaderboard({ day, level, session, onSignIn, onBack }: {
  day: string; level: number; session: Session | null; onSignIn: () => void; onBack: () => void;
}) {
  const { t, lang } = useI18n();
  const B = t.board;
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (!cloudEnabled) return;
    leaderboard(day).then(setRows).catch(() => setErr(true));
  }, [day, session?.user.id]);
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d).toLocaleDateString(lang, { month: 'long', day: 'numeric' });
  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" aria-label={t.common.back} onClick={onBack}><IconBack /></button>
        <div className="tb-title"><strong>{B.title(date)}</strong><span>{t.levels[level]} · {B.subtitle}</span></div>
      </header>
      <div className="page-body narrow">
        {!cloudEnabled && <div className="card empty-state"><span className="empty-icon"><IconTrophy /></span><p>{t.account.unavailable}</p></div>}
        {cloudEnabled && !session && (
          <button className="card cta" onClick={onSignIn}><IconTrophy /><span>{B.signIn}</span></button>
        )}
        {err && <p className="muted">{t.account.error}</p>}
        {cloudEnabled && rows === null && !err && <p className="muted">{t.common.loading}</p>}
        {rows && !rows.length && <div className="card empty-state"><span className="empty-icon"><IconTrophy /></span><p>{B.empty}</p></div>}
        {rows && rows.length > 0 && (
          <ol className="card board-list">
            {rows.map((r) => (
              <li key={r.rank + r.nickname} className={r.is_me ? 'me' : ''}>
                <span className={'rank' + (r.rank <= 3 ? ' top' : '')}>{r.rank}</span>
                <span className="who">{r.nickname}{r.is_me ? ` · ${B.you}` : ''}</span>
                <span className="time">{fmtTime(r.time_ms)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
