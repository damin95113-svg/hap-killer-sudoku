import { bit, combos, digitsOf } from '../engine/core';
import type { Cage } from '../engine/types';

export function ComboPanel({ cages, values, selected, cageMap, struck, onStrike }: {
  cages: Cage[]; values: number[]; selected: number[]; cageMap: number[];
  struck: Record<number, number[]>; onStrike: (cage: number, mask: number) => void;
}) {
  if (!selected.length) {
    return <section className="combo empty"><p>칸을 누르면 그 케이지에서 가능한 숫자 조합이 여기 보여요. 여러 칸을 끌어서 선택하면 합계를 계산해 드려요.</p></section>;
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
        <div className="combo-head"><strong>선택 {selected.length}칸</strong>
          <span>{full.length ? `완전히 포함된 케이지 ${full.length}개 · 합 ${fullSum}` : '완전히 포함된 케이지 없음'}</span></div>
        <p className="combo-note">
          {rest.length === 0 ? `선택한 칸의 합은 정확히 ${fullSum}이에요.` : `케이지 밖 ${rest.length}칸${placedRest ? `(놓인 숫자 합 ${placedRest})` : ''}이 더 있어요. 한 줄·박스는 45, 두 줄은 90이에요.`}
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
      <div className="combo-head"><strong>합 {cg.sum}</strong><span>{cg.cells.length}칸 · 조합 {list.length}가지</span></div>
      <div className="chips">
        {list.map((m) => {
          const impossible = (m & pm) !== pm;
          const off = impossible || st.includes(m);
          return (
            <button key={m} className={'chip' + (off ? ' off' : '') + (impossible ? ' auto' : '')} disabled={impossible}
              onClick={() => onStrike(k, m)} aria-pressed={st.includes(m)} title={impossible ? '이미 놓인 숫자와 맞지 않아요' : '눌러서 지우기/되살리기'}>
              {digitsOf(m).join('')}
            </button>
          );
        })}
      </div>
    </section>
  );
}
