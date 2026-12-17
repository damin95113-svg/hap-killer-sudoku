import { bit, combos, digitsOf } from '../engine/core';
import type { Cage } from '../engine/types';
import { useI18n } from '../i18n';

export function ComboPanel({ cages, values, selected, cageMap, struck, onStrike }: {
  cages: Cage[]; values: number[]; selected: number[]; cageMap: number[];
  struck: Record<number, number[]>; onStrike: (cage: number, mask: number) => void;
}) {
  const { t } = useI18n();
  const C = t.combo;
  if (!selected.length) {
    return <section className="combo empty"><p>{C.empty}</p></section>;
  }
  if (selected.length > 1) {
    const sel = new Set(selected);
    const full = cages.filter((c) => c.cells.every((x) => sel.has(x)));
    const covered = new Set(full.flatMap((c) => c.cells));
    const rest = selected.filter((c) => !covered.has(c));
    const fullSum = full.reduce((s, c) => s + c.sum, 0);
    const placedRest = rest.reduce((s, c) => s + values[c], 0);
    return (
      <section className="combo">
        <div className="combo-head"><strong>{C.selected(selected.length)}</strong>
          <span>{full.length ? C.full(full.length, fullSum) : C.noFull}</span></div>
        <p className="combo-note">
          {rest.length === 0 ? C.exact(fullSum) : C.rest(rest.length, placedRest)}
        </p>
      </section>
    );
  }
  const k = cageMap[selected[0]];
  const cg = cages[k];
  const placed = cg.cells.map((c) => values[c]).filter(Boolean);
  const pm = placed.reduce((m, d) => m | bit(d), 0);
  const list = combos(cg.cells.length, cg.sum);
  const st = struck[k] ?? [];
  return (
    <section className="combo">
      <div className="combo-head"><strong>{C.head(cg.sum)}</strong><span>{C.meta(cg.cells.length, list.length)}</span></div>
      <div className="chips">
        {list.map((m) => {
          const impossible = (m & pm) !== pm;
          const off = impossible || st.includes(m);
          return (
            <button key={m} className={'chip' + (off ? ' off' : '') + (impossible ? ' auto' : '')} disabled={impossible}
              onClick={() => onStrike(k, m)} aria-pressed={st.includes(m)} title={impossible ? C.impossible : C.toggle}>
              {digitsOf(m).join('')}
            </button>
          );
        })}
      </div>
    </section>
  );
}
