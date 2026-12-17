import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Board, type BoardOverlay } from './Board';
import { HintPanel, type HintView } from './HintPanel';
import { ComboPanel } from './ComboPanel';
import { computeHint } from '../engine/hint';
import { rowOf, colOf } from '../engine/core';
import {
  applyHint, autoNotes, cageOf, conflicts, elimList, erase, input, redo, restart, toggleStrike, undo,
  type Game, type Settings,
} from '../state/game';
import { fmtTime } from '../state/records';
import { LEVEL_NAMES } from '../data/bank';
import { IconBack, IconBulb, IconErase, IconMore, IconPause, IconPencil, IconPlay, IconRedo, IconUndo } from './icons';

interface Props {
  game: Game;
  setGame: (f: (g: Game) => Game) => void;
  settings: Settings;
  title: string;
  onExit: () => void;
  onWin: (g: Game) => void;
  onNext: () => void;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  persist: (g: Game) => void;
}

export function GameScreen({ game, setGame, settings, title, onExit, onWin, onNext, onOpenSettings, onOpenGuide, persist }: Props) {
  const [selected, setSelected] = useState<number[]>([]);
  const [notesMode, setNotesMode] = useState(false);
  const [hint, setHint] = useState<HintView | null>(null);
  const [paused, setPaused] = useState(false);
  const [menu, setMenu] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [hidden, setHidden] = useState(document.visibilityState === 'hidden');
  const [, force] = useState(0);

  // ---- clock (kept outside history and outside the board's render path)
  const clock = useRef<{ base: number; since: number | null }>({ base: game.elapsed, since: null });
  const running = !paused && !game.won && !hidden;
  const now = () => clock.current.base + (clock.current.since ? Date.now() - clock.current.since : 0);
  useEffect(() => {
    if (running) clock.current.since = Date.now();
    else if (clock.current.since) { clock.current.base += Date.now() - clock.current.since; clock.current.since = null; }
  }, [running]);
  useEffect(() => {
    const t = setInterval(() => force((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const onVis = () => {
      setHidden(document.visibilityState === 'hidden');
      if (document.visibilityState === 'hidden') persist({ ...gameRef.current, elapsed: now() });
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', onVis); };
  }, []);
  const gameRef = useRef(game);
  gameRef.current = game;

  // ---- persistence (debounced)
  useEffect(() => {
    const t = setTimeout(() => persist({ ...game, elapsed: now() }), 250);
    return () => clearTimeout(t);
  }, [game]);

  // ---- win
  const wonOnce = useRef(game.won);
  useEffect(() => {
    if (game.won && !wonOnce.current) {
      wonOnce.current = true;
      const final = { ...game, elapsed: now() };
      setGame(() => final);
      onWin(final);
      setSelected([]);
      setHint(null);
    }
  }, [game.won]);

  const cageMap = useMemo(() => cageOf(game), [game.cages]);
  const conf = useMemo(() => conflicts(game), [game.values, game.cages]);
  const counts = useMemo(() => {
    const c = new Array(10).fill(0);
    game.values.forEach((v) => v && c[v]++);
    return c;
  }, [game.values]);

  const act = useCallback((f: (g: Game) => Game) => { setHint(null); setGame(f); }, [setGame]);

  const onDigit = (d: number) => {
    if (paused || game.won) return;
    act((g) => input(g, selected, d, notesMode, settings));
  };
  const onErase = () => act((g) => erase(g, selected));
  const onHint = () => {
    if (paused || game.won) return;
    if (hint) { setHint(null); return; }
    const h = computeHint(game.cages, game.solution, game.values, game.notes, elimList(game));
    setHint({ hint: h, level: 1, step: 0 });
    setSelected([]);
  };
  const onApply = () => {
    if (!hint) return;
    const h = hint.hint;
    setGame((g) => applyHint(g, h, settings));
    if (h.kind === 'logic' && h.target) setSelected([h.target.cell]);
    setHint(null);
  };

  const onSelect = useCallback((cells: number[], mode: 'set' | 'add') => {
    setHint(null);
    setMenu(false);
    setSelected((cur) => (mode === 'set' ? cells : [...cur.filter((c) => !cells.includes(c)), ...cells]));
  }, []);

  // ---- keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key;
      if (/^[1-9]$/.test(k)) { onDigit(Number(k)); e.preventDefault(); return; }
      if (k === 'Backspace' || k === 'Delete' || k === '0') { onErase(); e.preventDefault(); return; }
      if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'z') { act(e.shiftKey ? redo : undo); e.preventDefault(); return; }
      if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'y') { act(redo); e.preventDefault(); return; }
      if (k === 'n' || k === 'N' || k === ' ') { setNotesMode((m) => !m); e.preventDefault(); return; }
      if (k === 'h' || k === 'H') { onHint(); return; }
      if (k === 'Escape') { setHint(null); setSelected([]); return; }
      const mv: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (mv[k]) {
        e.preventDefault();
        const cur = selected.length ? selected[selected.length - 1] : 40;
        const r = (rowOf(cur) + mv[k][0] + 9) % 9, c = (colOf(cur) + mv[k][1] + 9) % 9;
        onSelect([r * 9 + c], e.shiftKey ? 'add' : 'set');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- hint overlay
  const overlay = useMemo<BoardOverlay | null>(() => {
    if (!hint) return null;
    const h = hint.hint;
    if (h.kind === 'mistake' || h.kind === 'badNote') {
      return hint.level === 2 ? { region: [], cells: h.kind === 'badNote' ? h.cells : [], cages: [], elims: [], showCandIn: [], error: h.kind === 'mistake' ? h.cells : [] } : null;
    }
    if (h.kind === 'reveal') return { region: [], cells: [], cages: [], elims: [], showCandIn: [], place: h.target };
    if (h.kind !== 'logic') return null;
    if (hint.level === 1) {
      const s = h.chain[0];
      return { region: s.region.length ? s.region : s.cells, cells: [], cages: s.cages, elims: [], showCandIn: [] };
    }
    const s = h.chain[hint.step];
    const elimCells = [...new Set(s.elims.map((e) => e.cell))];
    return {
      region: s.region, cells: s.cells, cages: s.cages, elims: s.elims, cand: h.cands[hint.step],
      showCandIn: [...new Set([...s.cells, ...elimCells])].filter((c) => !game.values[c]),
      place: s.place[0],
    };
  }, [hint, game.values]);

  const filled = game.values.filter(Boolean).length;

  return (
    <div className="game">
      <header className="topbar">
        <button className="icon-btn" aria-label="홈으로" onClick={() => { persist({ ...game, elapsed: now() }); onExit(); }}><IconBack /></button>
        <div className="tb-title">
          <strong>{title}</strong>
          <span>{LEVEL_NAMES[game.level]} · {Math.round((filled / 81) * 100)}%{settings.mistakeCheck ? ` · 실수 ${game.mistakes}` : ''}{game.hints ? ` · 힌트 ${game.hints}` : ''}</span>
        </div>
        {settings.showTimer && <span className="timer" aria-label="경과 시간">{fmtTime(now())}</span>}
        <button className="icon-btn" aria-label={paused ? '계속하기' : '일시정지'} onClick={() => setPaused((p) => !p)} disabled={game.won}>{paused ? <IconPlay /> : <IconPause />}</button>
        <div className="menu-wrap">
          <button className="icon-btn" aria-label="메뉴" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><IconMore /></button>
          {menu && (
            <div className="menu" role="menu" onClick={() => setMenu(false)}>
              <button role="menuitem" onClick={() => act(autoNotes)} disabled={game.won}>후보 메모 자동 채우기</button>
              <button role="menuitem" onClick={() => act((g) => ({ ...g, notes: new Array(81).fill(0), past: [...g.past, { values: g.values, notes: g.notes, elims: g.elims }], future: [] }))} disabled={game.won}>메모 모두 지우기</button>
              <button role="menuitem" onClick={() => setConfirmRestart(true)}>처음부터 다시</button>
              <hr />
              <button role="menuitem" onClick={onOpenGuide}>전략 도감</button>
              <button role="menuitem" onClick={onOpenSettings}>설정</button>
            </div>
          )}
        </div>
      </header>

      <main className="play">
        <div className="board-wrap" onClick={(e) => e.stopPropagation()}>
          <Board
            cages={game.cages} values={game.values} notes={game.notes} solution={game.solution}
            selected={selected} conflicts={conf} mistakeCheck={settings.mistakeCheck}
            highlightSame={settings.highlightSame} highlightPeers={settings.highlightPeers}
            overlay={overlay} paused={paused} onSelect={onSelect}
          />
          {paused && <button className="resume" onClick={() => setPaused(false)}><IconPlay /> 계속하기</button>}
        </div>

        <aside className="side">
          <div className="info">
            {hint ? (
              <HintPanel view={hint} onClose={() => setHint(null)} onApply={onApply}
                onLevel={(l) => setHint((v) => v && { ...v, level: l, step: 0 })}
                onStep={(k) => setHint((v) => v && { ...v, step: k })} />
            ) : (
              <ComboPanel cages={game.cages} values={game.values} selected={selected} cageMap={cageMap}
                struck={game.struck} onStrike={(c, m) => setGame((g) => toggleStrike(g, c, m))} />
            )}
          </div>

          <div className="tools">
            <button className="tool" onClick={() => act(undo)} disabled={!game.past.length || game.won}><IconUndo /><span>되돌리기</span></button>
            <button className="tool" onClick={() => act(redo)} disabled={!game.future.length || game.won}><IconRedo /><span>다시</span></button>
            <button className="tool" onClick={onErase} disabled={!selected.length || game.won}><IconErase /><span>지우기</span></button>
            <button className={'tool' + (notesMode ? ' on' : '')} aria-pressed={notesMode} onClick={() => setNotesMode((m) => !m)}>
              <IconPencil /><span>메모 {notesMode ? '켬' : '끔'}</span>
            </button>
            <button className={'tool hint-tool' + (hint ? ' on' : '')} onClick={onHint} disabled={game.won}><IconBulb /><span>힌트</span></button>
          </div>

          <div className={'pad' + (notesMode ? ' notes' : '')}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
              <button key={d} className={'key' + (counts[d] >= 9 ? ' done' : '')} onClick={() => onDigit(d)} aria-label={`숫자 ${d}`}>
                <span className="kd">{d}</span>
                <span className="kc">{counts[d] >= 9 ? '✓' : 9 - counts[d]}</span>
              </button>
            ))}
          </div>
        </aside>
      </main>

      {confirmRestart && (
        <div className="scrim" onClick={() => setConfirmRestart(false)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h3>처음부터 다시 풀까요?</h3>
            <p>입력한 숫자와 메모, 시간이 모두 초기화돼요.</p>
            <div className="row-end">
              <button className="btn" onClick={() => setConfirmRestart(false)}>취소</button>
              <button className="btn primary" onClick={() => { clock.current = { base: 0, since: running ? Date.now() : null }; wonOnce.current = false; act(restart); setConfirmRestart(false); }}>다시 시작</button>
            </div>
          </div>
        </div>
      )}

      {game.won && (
        <div className="scrim">
          <div className="dialog win" role="dialog" aria-modal="true">
            <div className="win-mark" aria-hidden="true">45</div>
            <h3>완성했어요!</h3>
            <dl className="win-stats">
              <div><dt>시간</dt><dd>{fmtTime(game.elapsed)}</dd></div>
              <div><dt>힌트</dt><dd>{game.hints}</dd></div>
              <div><dt>실수</dt><dd>{game.mistakes}</dd></div>
            </dl>
            <div className="row-end">
              <button className="btn" onClick={onExit}>홈</button>
              {!game.daily && <button className="btn primary" onClick={onNext}>다음 퍼즐</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
