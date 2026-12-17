import { useEffect, useState } from 'react';
import { fmtTime, type Records } from '../state/records';
import { saveFavs, type Fav } from '../state/prefs';
import { useI18n } from '../i18n';
import { titleOf } from '../lib/title';
import { formatCode } from '../engine/seedCode';
import { decode } from '../data/bank';
import { loadPuzzle } from '../data/puzzles';
import type { Puzzle } from '../engine/types';
import { Board } from './Board';
import { IconBack, IconPlay, IconStar } from './icons';

const EMPTY = new Array(81).fill(0);
const NONE = new Set<number>();

function Thumb({ fav }: { fav: Fav }) {
  const [p, setP] = useState<Puzzle | null>(() => (fav.raw ? decode(fav.pid, fav.raw) : null));
  useEffect(() => { if (!p && !fav.pid.startsWith('S-')) loadPuzzle(fav.pid).then(setP).catch(() => {}); }, [fav.pid]);
  if (!p) return <div className="fav-thumb empty" aria-hidden="true" />;
  return (
    <div className="fav-thumb" aria-hidden="true">
      <Board cages={p.cages} values={EMPTY} notes={EMPTY} solution={p.solution} selected={[]} conflicts={NONE}
        mistakeCheck={false} highlightSame={false} highlightPeers={false} onSelect={() => {}} readOnly />
    </div>
  );
}

export function Favorites({ favs, records, onChange, onPlay, onBack }: {
  favs: Fav[]; records: Records; onChange: (f: Fav[]) => void; onPlay: (f: Fav) => void; onBack: () => void;
}) {
  const { t } = useI18n();
  const F = t.favorites;
  const remove = (pid: string) => { const next = favs.filter((f) => f.pid !== pid); saveFavs(next); onChange(next); };
  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" aria-label={t.common.back} onClick={onBack}><IconBack /></button>
        <div className="tb-title"><strong>{F.title}</strong><span>{F.subtitle}</span></div>
      </header>
      <div className="page-body">
        {!favs.length && (
          <div className="card empty-state">
            <span className="empty-icon"><IconStar /></span>
            <p>{F.empty}</p>
          </div>
        )}
        <div className="fav-grid">
          {favs.map((f) => {
            const done = records.done[f.pid];
            const daily = f.pid.startsWith('D-') ? f.pid.slice(2) : undefined;
            return (
              <article key={f.pid} className="card fav">
                <Thumb fav={f} />
                <div className="fav-body">
                  <strong>{titleOf({ pid: f.pid, level: f.level, daily: undefined }, t)}</strong>
                  <span className="muted">
                    {daily ? daily.replace(/-/g, '.') + ' · ' : ''}{t.levels[f.level]}
                    {f.pid.startsWith('S-') ? ` · ${formatCode(f.pid.slice(2))}` : ''}
                    {done ? ` · ${F.solvedIn(fmtTime(done.time))}` : ''}
                  </span>
                  <div className="fav-actions">
                    <button className="btn sm ghost" onClick={() => remove(f.pid)}>{F.remove}</button>
                    <button className="btn sm primary" onClick={() => onPlay(f)}><IconPlay /> {F.play}</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
