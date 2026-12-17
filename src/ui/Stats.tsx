import { LEVEL_NAMES } from '../data/bank';
import { fmtTime, type Records } from '../state/records';
import { IconBack } from './icons';

export function Stats({ records, onBack }: { records: Records; onBack: () => void }) {
  const totalWon = [1, 2, 3, 4, 5].reduce((s, l) => s + records.levels[l].won, 0);
  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" aria-label="뒤로" onClick={onBack}><IconBack /></button>
        <div className="tb-title"><strong>기록</strong><span>이 기기에 저장돼요</span></div>
      </header>
      <div className="page-body">
        <section className="kpis">
          <div className="kpi"><strong>{totalWon}</strong><span>완료한 퍼즐</span></div>
          <div className="kpi"><strong>{records.daily.streak}</strong><span>오늘의 퍼즐 연속</span></div>
          <div className="kpi"><strong>{records.daily.best}</strong><span>최장 연속</span></div>
        </section>
        <section className="card">
          <table className="stat-table">
            <thead><tr><th>난이도</th><th>완료</th><th>최고 기록</th><th>평균</th><th>힌트 없이</th></tr></thead>
            <tbody>
              {[1, 2, 3, 4, 5].map((l) => {
                const s = records.levels[l];
                return (
                  <tr key={l}>
                    <td><span className={'badge t' + Math.min(4, l)}>{LEVEL_NAMES[l]}</span></td>
                    <td>{s.won}<small>/{s.played}</small></td>
                    <td>{s.best != null ? fmtTime(s.best) : '–'}</td>
                    <td>{s.won ? fmtTime(s.total / s.won) : '–'}</td>
                    <td>{s.noHint}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="muted">최고 기록은 힌트 없이 푼 판만 집계해요.</p>
        </section>
      </div>
    </div>
  );
}
