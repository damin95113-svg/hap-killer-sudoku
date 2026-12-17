import { useState } from 'react';
import { DAILY_LEVEL, todayKey } from '../data/bank';
import type { Game } from '../state/game';
import type { Puzzle } from '../engine/types';
import { Board } from './Board';
import { fmtTime, type Records } from '../state/records';
import { useI18n } from '../i18n';
import { titleOf } from '../lib/title';
import { IconBook, IconCal, IconChart, IconDownload, IconGear, IconInfinity, IconPlay, IconStar, IconTrophy, IconUser } from './icons';
import { rankingsOn } from '../cloud/cloud';

interface Props {
  saved: Game | null;
  daily: Puzzle | null;
  records: Records;
  levelCounts: number[];
  favCount: number;
  signedIn: boolean;
  onContinue: () => void;
  onLevel: (l: number) => void;
  onDaily: () => void;
  onEndless: (l: number) => void;
  onCode: (code: string) => boolean;
  onGuide: () => void;
  onStats: () => void;
  onFavorites: () => void;
  onAccount: () => void;
  onRanking: () => void;
  onSettings: () => void;
  onInstall?: () => void;
}

export function Mark() {
  // brand mark: a dashed cage around the sum "45"
  return (
    <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
      <rect x="3" y="3" width="58" height="58" rx="14" className="mark-bg" />
      <rect x="11" y="11" width="42" height="42" rx="7" className="mark-cage" />
      <text x="17" y="27" className="mark-sum">45</text>
    </svg>
  );
}

const EMPTY = new Array(81).fill(0);
const NONE = new Set<number>();

export function Home(p: Props) {
  const { t, lang } = useI18n();
  const H = t.home;
  const today = todayKey();
  const dailyDone = p.records.daily.last === today;
  const dl = DAILY_LEVEL[new Date().getDay()];
  const s = p.saved && !p.saved.won ? p.saved : null;
  const doneByLevel = (l: number) => Object.keys(p.records.done).filter((k) => k.startsWith(`L${l}-`)).length;
  const [code, setCode] = useState('');
  const [bad, setBad] = useState(false);
  const dateLabel = new Date().toLocaleDateString(lang, { month: 'short', day: 'numeric', weekday: 'short' });
  return (
    <div className="home">
      <aside className="home-side">
      <header className="home-head">
        <Mark />
        <div>
          <h1>{t.appName}</h1>
          <p>{t.tagline}</p>
        </div>
      </header>
      <nav className="home-nav">
        <button onClick={p.onGuide}><IconBook /><span>{H.navGuide}</span></button>
        <button onClick={p.onStats}><IconChart /><span>{H.navStats}</span></button>
        {rankingsOn && <button onClick={p.onRanking}><IconTrophy /><span>{H.navRanking}</span></button>}
        <button onClick={p.onFavorites}><IconStar /><span>{H.navFavorites}{p.favCount ? ` ${p.favCount}` : ''}</span></button>
        <button onClick={p.onAccount} className={p.signedIn ? 'signed' : ''}><IconUser /><span>{H.navAccount}</span></button>
        <button onClick={p.onSettings}><IconGear /><span>{H.navSettings}</span></button>
      </nav>
      </aside>

      <div className="home-grid">
        <div className="home-top">
        {s && (
          <button className="card cont" onClick={p.onContinue}>
            <span className="cont-play"><IconPlay /></span>
            <span className="cont-text">
              <strong>{H.continue}</strong>
              <span>{titleOf(s, t)} · {Math.round((s.values.filter(Boolean).length / 81) * 100)}% · {fmtTime(s.elapsed)}</span>
            </span>
          </button>
        )}

        </div>

        <div className="home-main">
        <button className={'card daily' + (dailyDone ? ' done' : '')} onClick={p.onDaily}>
          <span className="daily-icon"><IconCal /></span>
          <span className="cont-text">
            <strong>{H.daily}</strong>
            <span>{dateLabel} · {t.levels[dl]}{dailyDone ? ` · ${H.dailyDone}` : ''}</span>
          </span>
          <span className="streak">{p.records.daily.streak}<small>{H.streak}</small></span>
        </button>

        {p.daily && (
          <button className="hero" onClick={p.onDaily} aria-label={H.heroPlay}>
            <Board cages={p.daily.cages} values={EMPTY} notes={EMPTY} solution={p.daily.solution} selected={[]} conflicts={NONE}
              mistakeCheck={false} highlightSame={false} highlightPeers={false} onSelect={() => {}} readOnly />
            <span className="hero-cap">{dailyDone ? H.heroDone : H.heroPlay}</span>
          </button>
        )}

        </div>

        <div className="home-col">
        <section className="levels" aria-labelledby="h-new">
          <h2 id="h-new">{H.newGame}</h2>
          {[1, 2, 3, 4, 5].map((l) => {
            const done = doneByLevel(l), total = p.levelCounts[l] || 0;
            return (
              <button key={l} className={'level lv' + l} onClick={() => p.onLevel(l)}>
                <span className="lv-pips" aria-hidden="true">{[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= l ? 'on' : ''} />)}</span>
                <span className="lv-text"><strong>{t.levels[l]}</strong><small>{t.levelDesc[l]}</small>
                  <span className="lv-bar" aria-hidden="true"><b style={{ width: total ? `${Math.min(100, (done / total) * 100)}%` : 0 }} /></span></span>
                <span className="lv-prog">{total ? `${done}/${total}` : ''}</span>
              </button>
            );
          })}
        </section>

        <section className="card endless" aria-labelledby="h-endless">
          <div className="endless-head">
            <span className="daily-icon endless-icon"><IconInfinity /></span>
            <div>
              <h2 id="h-endless">{H.endless}</h2>
              <p className="muted">{H.endlessDesc}</p>
            </div>
          </div>
          <div className="endless-levels" role="group" aria-label={H.endless}>
            {[1, 2, 3, 4, 5].map((l) => (
              <button key={l} className={'chip-btn lv' + l} onClick={() => p.onEndless(l)}>{t.levels[l]}</button>
            ))}
          </div>
          <form className="code-row" onSubmit={(e) => { e.preventDefault(); const ok = p.onCode(code); setBad(!ok); if (ok) setCode(''); }}>
            <label className="sr-only" htmlFor="code">{H.enterCode}</label>
            <input id="code" value={code} onChange={(e) => { setCode(e.target.value); setBad(false); }} placeholder={H.codePlaceholder}
              autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-invalid={bad} aria-describedby="code-help" />
            <button className="btn" type="submit" disabled={code.replace(/[^0-9a-z]/gi, '').length < 11}>{H.play}</button>
          </form>
          <p id="code-help" className={'muted code-help' + (bad ? ' err' : '')}>{bad ? H.invalidCode : H.enterCode}</p>
        </section>

        {p.onInstall && (
          <button className="card install-card" onClick={p.onInstall}>
            <IconDownload /><span>{H.install}</span>
          </button>
        )}
        </div>
      </div>
    </div>
  );
}
