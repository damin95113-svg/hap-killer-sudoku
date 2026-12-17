import { fmtTime, levelStats, type Records } from '../state/records';
import { useI18n } from '../i18n';
import { IconBack } from './icons';

export function Stats({ records, onBack }: { records: Records; onBack: () => void }) {
  const { t } = useI18n();
  const S = t.stats;
  const rows = [1, 2, 3, 4, 5].map((l) => [l, levelStats(records, l)] as const);
  const totalWon = Object.keys(records.done).length;
  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" aria-label={t.common.back} onClick={onBack}><IconBack /></button>
        <div className="tb-title"><strong>{S.title}</strong><span>{S.subtitle}</span></div>
      </header>
      <div className="page-body">
        <section className="kpis">
          <div className="kpi"><strong>{totalWon}</strong><span>{S.solved}</span></div>
          <div className="kpi"><strong>{records.daily.streak}</strong><span>{S.streak}</span></div>
          <div className="kpi"><strong>{records.daily.best}</strong><span>{S.best}</span></div>
        </section>
        <section className="card">
          <table className="stat-table">
            <thead><tr><th>{S.level}</th><th>{S.won}</th><th>{S.bestTime}</th><th>{S.avg}</th><th>{S.noHint}</th></tr></thead>
            <tbody>
              {rows.map(([l, s]) => (
                <tr key={l}>
                  <td><span className={'badge t' + Math.min(4, l)}>{t.levels[l]}</span></td>
                  <td>{s.won}<small>/{s.played}</small></td>
                  <td>{s.best != null ? fmtTime(s.best) : '–'}</td>
                  <td>{s.won ? fmtTime(s.total / s.won) : '–'}</td>
                  <td>{s.noHint}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">{S.note}</p>
        </section>
      </div>
    </div>
  );
}
