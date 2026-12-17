import { memo, useMemo, useRef } from 'react';
import { bit, boxOf, colOf, digitsOf, rowOf } from '../engine/core';
import type { Cage, CellDigit } from '../engine/types';
import { useI18n } from '../i18n';

export interface BoardOverlay {
  region: number[];
  cells: number[];
  cages: number[];
  /** candidate grid to show in focus cells (engine view) */
  cand?: number[];
  elims: CellDigit[];
  place?: CellDigit;
  showCandIn: number[];
  error?: number[];
}

interface Props {
  cages: Cage[];
  values: number[];
  notes: number[];
  solution: number[];
  selected: number[];
  conflicts: Set<number>;
  mistakeCheck: boolean;
  highlightSame: boolean;
  highlightPeers: boolean;
  overlay?: BoardOverlay | null;
  paused?: boolean;
  onSelect: (cells: number[], mode: 'set' | 'add') => void;
  readOnly?: boolean;
}

const S = 100;
const INSET = 7;
const NOTE_X = [28, 52, 76];
const NOTE_Y = [42, 64, 86];

function cagePath(cells: number[]): string {
  const set = new Set(cells);
  const inC = (r: number, c: number) => r >= 0 && r < 9 && c >= 0 && c < 9 && set.has(r * 9 + c);
  const d = INSET;
  let p = '';
  for (const i of cells) {
    const r = rowOf(i), c = colOf(i), x0 = c * S, y0 = r * S, x1 = x0 + S, y1 = y0 + S;
    const seg = (ax: number, ay: number, bx: number, by: number) => { p += `M${ax} ${ay}L${bx} ${by}`; };
    if (!inC(r - 1, c)) {
      const l = !inC(r, c - 1) ? x0 + d : inC(r - 1, c - 1) ? x0 - d : x0;
      const rr = !inC(r, c + 1) ? x1 - d : inC(r - 1, c + 1) ? x1 + d : x1;
      seg(l, y0 + d, rr, y0 + d);
    }
    if (!inC(r + 1, c)) {
      const l = !inC(r, c - 1) ? x0 + d : inC(r + 1, c - 1) ? x0 - d : x0;
      const rr = !inC(r, c + 1) ? x1 - d : inC(r + 1, c + 1) ? x1 + d : x1;
      seg(l, y1 - d, rr, y1 - d);
    }
    if (!inC(r, c - 1)) {
      const t = !inC(r - 1, c) ? y0 + d : inC(r - 1, c - 1) ? y0 - d : y0;
      const b = !inC(r + 1, c) ? y1 - d : inC(r + 1, c - 1) ? y1 + d : y1;
      seg(x0 + d, t, x0 + d, b);
    }
    if (!inC(r, c + 1)) {
      const t = !inC(r - 1, c) ? y0 + d : inC(r - 1, c + 1) ? y0 - d : y0;
      const b = !inC(r + 1, c) ? y1 - d : inC(r + 1, c + 1) ? y1 + d : y1;
      seg(x1 - d, t, x1 - d, b);
    }
  }
  return p;
}

const GridLines = memo(function GridLines() {
  const thin: string[] = [], thick: string[] = [];
  for (let k = 1; k < 9; k++) (k % 3 ? thin : thick).push(`M${k * S} 0V900M0 ${k * S}H900`);
  return (
    <g pointerEvents="none">
      <path d={thin.join('')} className="g-thin" />
      <path d={thick.join('')} className="g-thick" />
      <rect x={1.5} y={1.5} width={897} height={897} rx={14} className="g-frame" />
    </g>
  );
});

export const Board = memo(function Board(p: Props) {
  const { t } = useI18n();
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ active: boolean; last: number; moved: boolean; start: number }>({ active: false, last: -1, moved: false, start: -1 });

  const cagePaths = useMemo(() => p.cages.map((c) => cagePath(c.cells)), [p.cages]);
  const cageMap = useMemo(() => {
    const m = new Array<number>(81).fill(-1);
    p.cages.forEach((c, k) => c.cells.forEach((i) => (m[i] = k)));
    return m;
  }, [p.cages]);

  const sel = p.selected;
  const primary = sel.length ? sel[sel.length - 1] : -1;
  const selSet = new Set(sel);
  const selDigit = primary >= 0 ? p.values[primary] : 0;
  const ov = p.overlay;
  const regionSet = new Set(ov?.region ?? []);
  const ovCells = new Set(ov?.cells ?? []);
  const ovCages = new Set(ov?.cages ?? []);
  const showCand = new Set(ov?.showCandIn ?? []);
  const errSet = new Set(ov?.error ?? []);
  const elimMap = new Map<number, number>();
  for (const e of ov?.elims ?? []) elimMap.set(e.cell, (elimMap.get(e.cell) ?? 0) | bit(e.digit));
  const selCage = primary >= 0 ? cageMap[primary] : -1;

  const cellFromEvent = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 9, y = ((e.clientY - r.top) / r.height) * 9;
    if (x < 0 || y < 0 || x >= 9 || y >= 9) return -1;
    return Math.floor(y) * 9 + Math.floor(x);
  };

  const fills: string[] = [];
  for (let i = 0; i < 81; i++) {
    let f = 'var(--cell)';
    const peer = primary >= 0 && p.highlightPeers && (rowOf(i) === rowOf(primary) || colOf(i) === colOf(primary) || boxOf(i) === boxOf(primary));
    if (ov) {
      if (regionSet.has(i)) f = 'var(--cell-region)';
      if (ovCells.has(i)) f = 'var(--cell-hint)';
      if (errSet.has(i)) f = 'var(--cell-err)';
      if (ov.place?.cell === i) f = 'var(--cell-target)';
    } else {
      if (peer || (p.highlightPeers && selCage >= 0 && cageMap[i] === selCage)) f = 'var(--cell-peer)';
      // the selected cells themselves are drawn by the animated selection layer below
    }
    fills.push(f);
  }

  const cursorOn = !ov && !p.readOnly && primary >= 0;
  // appearing from nothing: fade in place instead of gliding from the last position
  const wasOn = useRef(false);
  const jump = cursorOn && !wasOn.current;
  wasOn.current = cursorOn;
  return (
    <div className="board-box">
    {/* cell fills live in a lower layer; the selection cursor is an HTML layer so its glide runs on the compositor */}
    <svg className="board-under" viewBox="-4 -4 908 908" aria-hidden="true">
      <rect x={0} y={0} width={900} height={900} rx={14} style={{ fill: 'var(--cell)' }} />
      {fills.map((f, i) => (f === 'var(--cell)' ? null : (
        <rect key={i} x={colOf(i) * S} y={rowOf(i) * S} width={S} height={S} style={{ fill: f }} />
      )))}
      {!ov && !p.readOnly && sel.length > 1 && sel.map((c) => (
        <rect key={'s' + c} x={colOf(c) * S + 2} y={rowOf(c) * S + 2} width={S - 4} height={S - 4} rx={10} className="sel-multi" />
      ))}
    </svg>
    <div className={'sel-cursor' + (cursorOn ? '' : ' off') + (jump ? ' jump' : '')} aria-hidden="true"
      style={{ transform: `translate(${(Math.max(primary, 0) % 9) * 104.1667}%, ${Math.floor(Math.max(primary, 0) / 9) * 104.1667}%)` }} />
    <svg
      ref={svgRef}
      className={'board' + (p.paused ? ' paused' : '')}
      viewBox="-4 -4 908 908"
      role="grid"
      aria-label={t.game.board}
      onPointerDown={(e) => {
        if (p.readOnly) return;
        const c = cellFromEvent(e);
        if (c < 0) return;
        (e.target as Element).setPointerCapture?.(e.pointerId);
        drag.current = { active: true, last: c, moved: false, start: c };
        p.onSelect([c], e.shiftKey || e.metaKey || e.ctrlKey ? 'add' : 'set');
      }}
      onPointerMove={(e) => {
        if (!drag.current.active) return;
        const c = cellFromEvent(e);
        if (c < 0 || c === drag.current.last) return;
        drag.current.last = c;
        drag.current.moved = true;
        p.onSelect([c], 'add');
      }}
      onPointerUp={() => (drag.current.active = false)}
      onPointerCancel={() => (drag.current.active = false)}
    >
      <GridLines />
      <g pointerEvents="none">
        {p.cages.map((_c, k) => (
          <path key={k} d={cagePaths[k]} className={'cage' + (ovCages.has(k) ? ' cage-hint' : '') + (!ov && p.highlightPeers && k === selCage ? ' cage-sel' : '')} />
        ))}
        {p.cages.map((c, k) => {
          const i = c.cells[0];
          const x = colOf(i) * S, y = rowOf(i) * S;
          const w = c.sum >= 10 ? 33 : 20;
          return (
            <g key={'s' + k} data-tour={k === 0 ? 'sum' : undefined}>
              <rect x={x + 3} y={y + 3} width={w} height={26} rx={4} style={{ fill: !ov && !p.readOnly && selSet.has(i) ? 'var(--cell-sel)' : fills[i] }} className="sum-knock" />
              <text x={x + 5.5} y={y + 23} className={'sum' + (ovCages.has(k) ? ' sum-hint' : '')}>{c.sum}</text>
            </g>
          );
        })}
      </g>
      {!p.paused && (
        <g pointerEvents="none">
          {p.values.map((v, i) => {
            const x = colOf(i) * S, y = rowOf(i) * S;
            if (v) {
              const wrong = (p.mistakeCheck && v !== p.solution[i]) || p.conflicts.has(i);
              return (
                <g key={i}>
                  <text key={v} x={x + 50} y={y + 54} className={'digit' + (wrong ? ' wrong' : '') + (p.highlightSame && !ov && selDigit === v ? ' same' : '') + (p.readOnly ? '' : ' pop')}>{v}</text>
                  {wrong && <rect x={x + 36} y={y + 82} width={28} height={4} rx={2} className="wrong-bar" />}
                </g>
              );
            }
            if (ov && ov.place?.cell === i) {
              return <text key={i} x={x + 50} y={y + 54} className="digit digit-hint pop">{ov.place.digit}</text>;
            }
            const useCand = ov?.cand && showCand.has(i);
            const mask = useCand ? ov!.cand![i] : p.notes[i];
            if (!mask) return null;
            const el = elimMap.get(i) ?? 0;
            return (
              <g key={i}>
                {digitsOf(mask).map((d) => {
                  const nx = x + NOTE_X[(d - 1) % 3], ny = y + NOTE_Y[Math.floor((d - 1) / 3)];
                  const gone = el & bit(d);
                  return (
                    <g key={d}>
                      {gone ? <circle cx={nx} cy={ny - 1} r={11} className="note-elim-bg" /> : null}
                      <text x={nx} y={ny} className={'note' + (useCand ? ' note-engine' : '') + (gone ? ' note-elim' : '') + (p.highlightSame && !ov && selDigit === d ? ' note-same' : '')}>{d}</text>
                      {gone ? <path d={`M${nx - 8} ${ny + 6}L${nx + 8} ${ny - 8}`} className="note-strike" /> : null}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>
      )}
      {p.paused && <text x={450} y={460} className="paused-label">{t.game.paused}</text>}
    </svg>
    </div>
  );
});
