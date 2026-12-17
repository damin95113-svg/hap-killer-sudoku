import { LEVEL_DESC, LEVEL_NAMES, DAILY_LEVEL, todayKey } from '../data/bank';
import type { Game } from '../state/game';
import type { Puzzle } from '../engine/types';
import { Board } from './Board';
import { fmtTime, type Records } from '../state/records';
import { IconBook, IconCal, IconChart, IconGear, IconPlay } from './icons';

interface Props {
  saved: Game | null;
  daily: Puzzle | null;
  records: Records;
  levelCounts: number[];
  onContinue: () => void;
  onLevel: (l: number) => void;
  onDaily: () => void;
  onGuide: () => void;
  onStats: () => void;
  onSettings: () => void;
}

function Mark() {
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
  const today = todayKey();
  const dailyDone = p.records.daily.last === today;
  const dl = DAILY_LEVEL[new Date().getDay()];
  const s = p.saved && !p.saved.won ? p.saved : null;
  const doneByLevel = (l: number) => Object.keys(p.records.done).filter((k) => k.startsWith(`L${l}-`)).length;
  return (
    <div className="home">
      <header className="home-head">
        <Mark />
        <div>
          <h1>합</h1>
          <p>킬러 스도쿠 · 케이지의 합으로 푸는 논리 퍼즐</p>
        </div>
      </header>

      <div className="home-grid">
        {s && (
          <button className="card cont" onClick={p.onContinue}>
            <span className="cont-play"><IconPlay /></span>
            <span className="cont-text">
              <strong>이어하기</strong>
              <span>{s.daily ? '오늘의 퍼즐' : `${LEVEL_NAMES[s.level]} #${s.pid.split('-')[1]}`} · {Math.round((s.values.filter(Boolean).length / 81) * 100)}% · {fmtTime(s.elapsed)}</span>
            </span>
          </button>
        )}

        <button className={'card daily' + (dailyDone ? ' done' : '')} onClick={p.onDaily}>
          <span className="daily-icon"><IconCal /></span>
          <span className="cont-text">
            <strong>오늘의 퍼즐</strong>
            <span>{today.replace(/-/g, '.')} · {LEVEL_NAMES[dl]}{dailyDone ? ' · 완료' : ''}</span>
          </span>
          <span className="streak" title="연속 완료">{p.records.daily.streak}<small>일 연속</small></span>
        </button>

        {p.daily && (
          <button className="hero" onClick={p.onDaily} aria-label="오늘의 퍼즐 시작">
            <Board cages={p.daily.cages} values={EMPTY} notes={EMPTY} solution={p.daily.solution} selected={[]} conflicts={NONE}
              mistakeCheck={false} highlightSame={false} highlightPeers={false} onSelect={() => {}} readOnly />
            <span className="hero-cap">{dailyDone ? '오늘의 퍼즐 완료 · 다시 보기' : '오늘의 퍼즐 풀기'}</span>
          </button>
        )}

        <section className="levels" aria-label="난이도">
          <h2>새 게임</h2>
          {[1, 2, 3, 4, 5].map((l) => {
            const done = doneByLevel(l), total = p.levelCounts[l] || 0;
            return (
              <button key={l} className={'level lv' + l} onClick={() => p.onLevel(l)}>
                <span className="lv-pips" aria-hidden="true">{[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= l ? 'on' : ''} />)}</span>
                <span className="lv-text"><strong>{LEVEL_NAMES[l]}</strong><small>{LEVEL_DESC[l]}</small></span>
                <span className="lv-prog">{total ? `${done}/${total}` : ''}</span>
              </button>
            );
          })}
        </section>
      </div>

      <nav className="home-nav">
        <button onClick={p.onGuide}><IconBook /><span>전략 도감</span></button>
        <button onClick={p.onStats}><IconChart /><span>기록</span></button>
        <button onClick={p.onSettings}><IconGear /><span>설정</span></button>
      </nav>
    </div>
  );
}
