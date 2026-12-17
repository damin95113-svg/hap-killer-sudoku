import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import * as cloud from '../cloud/cloud';
import type { PlayerRow, PuzzleRow } from '../cloud/cloud';
import { fmtTime } from '../state/records';
import { useI18n } from '../i18n';
import { IconBack, IconTrophy } from './icons';

type Tab = 'puzzle' | 'week' | 'all';

/** Regional-indicator flag for an ISO 3166 alpha-2 code. */
export const flag = (cc: string | null) =>
  cc && /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((c) => 0x1f1a5 + c.charCodeAt(0))) : '';

/** World rankings: one puzzle's time attack board, plus the weekly and all-time points boards. */
export function Leaderboard({ pid, puzzleTitle, session, onSignIn, onBack }: {
  pid: string; puzzleTitle: string; session: Session | null; onSignIn: () => void; onBack: () => void;
}) {
  const { t } = useI18n();
  const B = t.board;
  const [tab, setTab] = useState<Tab>('puzzle');
  const [rows, setRows] = useState<PuzzleRow[] | PlayerRow[] | null>(null);
  const [err, setErr] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!cloud.rankingsOn) return;
    let live = true;
    setRows(null); setErr(false);
    const force = nonce > 0;
    const load = tab === 'puzzle' ? cloud.puzzleBoard(pid, force) : cloud.globalBoard(tab, force);
    load.then((r) => live && setRows(r)).catch(() => live && setErr(true));
    return () => { live = false; };
  }, [tab, pid, session?.user.id, nonce]);

  const note = tab === 'puzzle' ? (pid.startsWith('D-') ? B.dailyNote : B.puzzleNote) : B.pointsNote;
  const total = rows?.[0]?.total ?? 0;

  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" aria-label={t.common.back} onClick={onBack}><IconBack /></button>
        <div className="tb-title"><strong>{B.title}</strong><span>{tab === 'puzzle' ? puzzleTitle : tab === 'week' ? B.tabWeek : B.tabAll}</span></div>
      </header>
      <div className="page-body narrow">
        <div className="seg rank-tabs" role="tablist">
          {(['puzzle', 'week', 'all'] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
              {k === 'puzzle' ? B.tabPuzzle : k === 'week' ? B.tabWeek : B.tabAll}
            </button>
          ))}
        </div>
        {cloud.rankDemo && <p className="rank-demo">{B.demo}</p>}
        {!cloud.rankingsOn && <div className="card empty-state"><span className="empty-icon"><IconTrophy /></span><p>{t.account.unavailable}</p></div>}
        {cloud.cloudEnabled && !session && (
          <button className="card cta" onClick={onSignIn}><IconTrophy /><span>{B.signIn}</span></button>
        )}
        <p className="muted rank-note">{note}{total ? ` · ${B.players(total)}` : ''}</p>
        {err && <p className="muted">{t.account.error} <button className="link" onClick={() => setNonce((n) => n + 1)}>{B.refresh}</button></p>}
        {cloud.rankingsOn && rows === null && !err && <p className="muted">{t.common.loading}</p>}
        {rows && !rows.length && <div className="card empty-state"><span className="empty-icon"><IconTrophy /></span><p>{B.empty}</p></div>}
        {rows && rows.length > 0 && (
          <ol className="card board-list">
            {rows.map((r) => (
              <li key={r.rank + ':' + r.nickname} className={r.is_me ? 'me' : ''}>
                <span className={'rank' + (r.rank <= 3 ? ' top' : '')}>{r.rank}</span>
                <span className="who">
                  {r.country && <span className="cc" aria-label={r.country}>{flag(r.country)}</span>}
                  {r.nickname}{r.is_me ? ` · ${B.you}` : ''}
                  {'time_ms' in r && r.first_try && <small className="first">{B.firstTry}</small>}
                </span>
                <span className="time">{'time_ms' in r ? fmtTime(r.time_ms) : B.pts(r.points)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
