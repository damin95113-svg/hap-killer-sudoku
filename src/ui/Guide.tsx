import { useState } from 'react';
import { combos, digitsOf } from '../engine/core';
import { IconBack } from './icons';
import { useI18n } from '../i18n';

export function Guide({ onBack, onReplay }: { onBack: () => void; onReplay: () => void }) {
  const { t } = useI18n();
  const G = t.guide;
  const [size, setSize] = useState(3);
  const [sum, setSum] = useState(15);
  const min = (size * (size + 1)) / 2, max = (size * (19 - size)) / 2;
  const s = Math.min(Math.max(sum, min), max);
  const list = combos(size, s);
  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" aria-label={t.common.back} onClick={onBack}><IconBack /></button>
        <div className="tb-title"><strong>{G.title}</strong><span>{G.subtitle}</span></div>
      </header>
      <div className="page-body">
        <section className="card calc">
          <h2>{G.calc}</h2>
          <div className="calc-row">
            <label>{G.cells}
              <div className="seg">{[2, 3, 4, 5, 6, 7].map((n) => <button key={n} className={n === size ? 'on' : ''} onClick={() => setSize(n)}>{n}</button>)}</div>
            </label>
            <label>{G.sum} <strong className="calc-sum">{s}</strong>
              <input type="range" min={min} max={max} value={s} onChange={(e) => setSum(Number(e.target.value))} aria-label={G.sum} />
            </label>
          </div>
          <div className="chips">{list.map((m) => <span key={m} className="chip static">{digitsOf(m).join('')}</span>)}</div>
          <p className="muted">{list.length === 1 ? G.one : G.many(list.length, digitsOf(list.reduce((a, b) => a & b, 511)).join(', ') || G.none)}</p>
        </section>
        <button className="card replay" onClick={onReplay}>{G.replay}</button>
        {G.sections.map((items, tier) => (
          <section key={tier} className="guide-sec">
            <h2><span className={'badge t' + tier}>{G.tiers[tier]}</span></h2>
            {items.map((it) => (
              <article key={it.name} className="card tech">
                <h3>{it.name}</h3>
                <p>{it.body}</p>
                {it.ex && <p className="ex">{it.ex}</p>}
              </article>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
