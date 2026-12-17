import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Board, type BoardOverlay } from './Board';
import { HintPanel, costsToken, type HintView } from './HintPanel';
import { Coach, type CoachStep } from './Tutorial';
import { useToast } from './Toast';
import { useI18n } from '../i18n';
import { dayIndex, encodeRaw } from '../data/bank';
import { formatCode } from '../engine/seedCode';
import { addTokens, markTut, seenTut, spendToken, tokensLeft, toggleFav, type Fav } from '../state/prefs';
import { adKind, banner, rewarded } from '../ads/ads';
import { cloudEnabled, rankingsOn } from '../cloud/cloud';
import { copyText, shareText, siteUrl } from '../lib/share';
import { ComboPanel } from './ComboPanel';
import { computeHint, type Hint } from '../engine/hint';
import { rowOf, colOf } from '../engine/core';
import {
  applyHint, autoNotes, cageOf, conflicts, elimList, erase, input, redo, restart, toggleStrike, undo,
  type Game, type Settings,
} from '../state/game';
import { fmtTime } from '../state/records';
import { IconBack, IconBulb, IconErase, IconMore, IconPause, IconPencil, IconPlay, IconRedo, IconStar, IconTrophy, IconUndo } from './icons';

interface Props {
  game: Game;
  setGame: (f: (g: Game) => Game) => void;
  settings: Settings;
  title: string;
  onExit: () => void;
  fav: boolean;
  favs: Fav[];
  onFavs: (f: Fav[]) => void;
  blocked: boolean;
  onWin: (g: Game) => void;
  onHome: () => void;
  onNext: () => void;
  onLeaderboard: () => void;
  onSignIn: () => void;
  winRank: WinRank | null;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  persist: (g: Game) => void;
}

export function GameScreen({ game, setGame, settings, title, fav, favs, onFavs, blocked, onExit, onWin, onHome, onNext, onLeaderboard, onSignIn, winRank, onOpenSettings, onOpenGuide, persist }: Props) {
  const { t } = useI18n();
  const toast = useToast();
  const [tokens, setTokensState] = useState(tokensLeft);
  const [adBusy, setAdBusy] = useState(false);
  const [preview, setPreview] = useState<(() => void) | null>(null);
  const [tour, setTour] = useState<'game' | 'favorites' | 'hint' | null>(() => (!seenTut('game') ? 'game' : !seenTut('favorites') ? 'favorites' : null));
  useEffect(() => { if (tour) markTut(tour); }, [tour]); // once per device, even if closed midway
  const paidKeys = useRef(new Set<string>());
  const isSeed = game.pid.startsWith('S-');
  const code = isSeed ? formatCode(game.pid.slice(2)) : '';
  useEffect(() => { void banner(true); return () => { void banner(false); }; }, []);
  const [selected, setSelected] = useState<number[]>([]);
  const [notesMode, setNotesMode] = useState(false);
  const [hint, setHint] = useState<HintView | null>(null);
  const [paused, setPaused] = useState(false);
  const [menu, setMenu] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [hidden, setHidden] = useState(document.visibilityState === 'hidden');

  // ---- clock (kept outside history and outside the board's render path)
  const clock = useRef<{ base: number; since: number | null }>({ base: game.elapsed, since: null });
  const running = !paused && !game.won && !hidden && !(tour && !blocked);
  const now = () => clock.current.base + (clock.current.since ? Date.now() - clock.current.since : 0);
  useEffect(() => {
    if (running) clock.current.since = Date.now();
    else if (clock.current.since) { clock.current.base += Date.now() - clock.current.since; clock.current.since = null; }
  }, [running]);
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
    // Starter puzzles teach the game, so their explanations are free; elsewhere a paid hint stays paid if reopened
    setHint({ hint: h, level: 1, step: 0, paid: game.level === 1 || !costsToken(h) || paidKeys.current.has(hintKey(h)) });
    setSelected([]);
    if (!seenTut('hint') && tour === null) setTour('hint');
  };
  /** Spend a token for this hint if needed. Returns false (and shows the out-of-tokens card) when none are left. */
  const pay = (v: HintView, why: 'level' | 'apply'): HintView | null => {
    if (v.paid) return v;
    const left = tokensLeft();
    if (left <= 0) { setHint({ ...v, out: why }); return null; }
    spendToken();
    setTokensState(left - 1);
    paidKeys.current.add(hintKey(v.hint));
    return { ...v, paid: true, out: undefined };
  };
  const onLevel = (l: 1 | 2) => {
    if (!hint) return;
    if (l === 1) { setHint({ ...hint, level: 1, step: 0, out: undefined }); return; }
    const v = pay(hint, 'level');
    if (v) setHint({ ...v, level: 2, step: 0 });
  };
  const onWatchAd = async () => {
    if (!hint) return;
    setAdBusy(true);
    const ok = await rewarded(adKind === 'none' ? () => new Promise<void>((res) => setPreview(() => res)) : undefined);
    setPreview(null);
    setAdBusy(false);
    if (!ok) return;
    addTokens(3);
    setTokensState(tokensLeft());
    toast(t.hint.adThanks);
    const why = hint.out;
    const v = pay({ ...hint, out: undefined }, why ?? 'level');
    if (!v) return;
    if (why === 'apply') doApply(v);
    else setHint({ ...v, level: 2, step: 0 });
  };
  const onApply = () => {
    if (!hint) return;
    const v = pay(hint, 'apply');
    if (v) doApply(v);
  };
  const doApply = (v: HintView) => {
    const h = v.hint;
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

  const toggleStar = () => {
    const raw = isSeed ? encodeRaw({ id: game.pid, level: game.level, score: 0, cages: game.cages, solution: game.solution, techniques: [] }) : undefined;
    const next = toggleFav(favs, game.pid, game.level, raw);
    onFavs(next);
    toast(fav ? t.favorites.removed : t.favorites.added);
    if (!seenTut('favorites')) markTut('favorites');
  };
  const copyCode = async () => {
    const ok = await copyText(`${code}\n${siteUrl()}${siteUrl() ? '?ref=code' : ''}#p-${code}`);
    toast(ok ? t.game.codeCopied(code) : code);
  };
  const onShare = async () => {
    const time = fmtTime(game.elapsed);
    const base = siteUrl();
    const ref = base ? base + '?ref=share' : '';
    // spoiler-free difficulty strip, Wordle style
    const strip = '🟦'.repeat(game.level) + '⬜'.repeat(5 - game.level);
    const [text, url] = game.daily
      ? [`${t.share.daily(dayIndex(game.daily) + 1, time, game.hints, game.mistakes)}\n${strip}`, ref ? ref + '#daily' : '']
      : isSeed
        ? [t.share.seed(t.levels[game.level], code, time), ref ? `${ref}#p-${code}` : '']
        : [`${t.share.level(title, time)}\n${strip}`, ref];
    const r = await shareText(text, url || undefined);
    if (r === 'copied') toast(t.game.shared);
  };
  const tourSteps = (k: 'game' | 'favorites' | 'hint'): CoachStep[] => {
    if (k === 'favorites') return [{ target: '[data-tour=fav]', ...t.tut.favorites[0] }];
    if (k === 'hint') return [{ target: '.info', ...t.tut.hint[0] }];
    const targets = ['.board-wrap', '[data-tour=sum]', '.info', '.pad', '[data-tour=notes]', '[data-tour=hint]', '[data-tour=menu]'];
    return t.tut.game.map((s, i) => ({ target: targets[i], ...s }));
  };

  return (
    <div className="game">
      <header className="topbar">
        <button className="icon-btn" aria-label={t.game.home} onClick={() => { persist({ ...game, elapsed: now() }); onExit(); }}><IconBack /></button>
        <div className="tb-title">
          <strong>{title}</strong>
          <span>{t.levels[game.level]} · {Math.round((filled / 81) * 100)}%{settings.mistakeCheck ? ` · ${t.game.mistakes(game.mistakes)}` : ''}{game.hints ? ` · ${t.game.hints(game.hints)}` : ''}</span>
        </div>
        {settings.showTimer && <Timer now={now} label={t.game.timer} />}
        <button className={'icon-btn star' + (fav ? ' on' : '')} aria-label={fav ? t.game.favRemove : t.game.favAdd} aria-pressed={fav} onClick={toggleStar} data-tour="fav"><IconStar filled={fav} /></button>
        <button className="icon-btn" aria-label={paused ? t.game.resume : t.game.pause} onClick={() => setPaused((p) => !p)} disabled={game.won}>{paused ? <IconPlay /> : <IconPause />}</button>
        <div className="menu-wrap">
          <button className="icon-btn" aria-label={t.game.menu} aria-expanded={menu} data-tour="menu" onClick={() => setMenu((m) => !m)}><IconMore /></button>
          {menu && (
            <div className="menu" role="menu" onClick={() => setMenu(false)}>
              <button role="menuitem" onClick={() => act(autoNotes)} disabled={game.won}>{t.game.autoNotes}</button>
              <button role="menuitem" onClick={() => act((g) => ({ ...g, notes: new Array(81).fill(0), past: [...g.past, { values: g.values, notes: g.notes, elims: g.elims }], future: [] }))} disabled={game.won}>{t.game.clearNotes}</button>
              <button role="menuitem" onClick={() => setConfirmRestart(true)}>{t.game.restart}</button>
              <button role="menuitem" onClick={toggleStar}>{fav ? t.game.favRemove : t.game.favAdd}</button>
              {isSeed && <button role="menuitem" onClick={copyCode}>{t.game.copyCode}</button>}
              {rankingsOn && <button role="menuitem" onClick={() => { persist({ ...game, elapsed: now() }); onLeaderboard(); }}>{t.game.menuRanking}</button>}
              <hr />
              <button role="menuitem" onClick={() => setTour('game')}>{t.game.tutorial}</button>
              <button role="menuitem" onClick={onOpenGuide}>{t.game.guide}</button>
              <button role="menuitem" onClick={onOpenSettings}>{t.game.settings}</button>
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
          {paused && <button className="resume" onClick={() => setPaused(false)}><IconPlay /> {t.game.resume}</button>}
        </div>

        <aside className="side">
          <div className="info">
            {hint ? (
              <HintPanel view={hint} tokens={tokens} adBusy={adBusy} onClose={() => setHint(null)} onApply={onApply}
                onLevel={onLevel} onWatchAd={onWatchAd}
                onStep={(k) => setHint((v) => v && { ...v, step: k })} />
            ) : (
              <ComboPanel cages={game.cages} values={game.values} selected={selected} cageMap={cageMap}
                struck={game.struck} onStrike={(c, m) => setGame((g) => toggleStrike(g, c, m))} />
            )}
          </div>

          <div className="tools">
            <button className="tool" onClick={() => act(undo)} disabled={!game.past.length || game.won}><IconUndo /><span>{t.game.undo}</span></button>
            <button className="tool" onClick={() => act(redo)} disabled={!game.future.length || game.won}><IconRedo /><span>{t.game.redo}</span></button>
            <button className="tool" onClick={onErase} disabled={!selected.length || game.won}><IconErase /><span>{t.game.erase}</span></button>
            <button className={'tool' + (notesMode ? ' on' : '')} aria-pressed={notesMode} onClick={() => setNotesMode((m) => !m)} data-tour="notes">
              <IconPencil /><span>{notesMode ? t.game.notesOn : t.game.notesOff}</span>
            </button>
            <button className={'tool hint-tool' + (hint ? ' on' : '')} onClick={onHint} disabled={game.won} data-tour="hint"><IconBulb /><span>{t.game.hint}</span></button>
          </div>

          <div className={'pad' + (notesMode ? ' notes' : '')}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
              <button key={d} className={'key' + (counts[d] >= 9 ? ' done' : '')} onClick={() => onDigit(d)} aria-label={t.game.digit(d)}>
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
            <h3>{t.game.restartTitle}</h3>
            <p>{t.game.restartBody}</p>
            <div className="row-end">
              <button className="btn" onClick={() => setConfirmRestart(false)}>{t.common.cancel}</button>
              <button className="btn primary" onClick={() => { clock.current = { base: 0, since: running ? Date.now() : null }; wonOnce.current = false; act(restart); setConfirmRestart(false); }}>{t.game.restartConfirm}</button>
            </div>
          </div>
        </div>
      )}

      {game.won && !blocked && (
        <div className="scrim">
          <div className="dialog win" role="dialog" aria-modal="true" aria-labelledby="win-title">
            <div className="win-mark" aria-hidden="true">45</div>
            <h3 id="win-title">{t.game.winTitle}</h3>
            <dl className="win-stats">
              <div><dt>{t.game.winTime}</dt><dd>{fmtTime(game.elapsed)}</dd></div>
              <div><dt>{t.game.winHints}</dt><dd>{game.hints}</dd></div>
              <div><dt>{t.game.winMistakes}</dt><dd>{game.mistakes}</dd></div>
            </dl>
            {rankingsOn && <WinRankCard r={winRank} onOpen={onLeaderboard} onSignIn={onSignIn} />}
            <button className="btn wide" onClick={onShare}>{t.game.winShare}</button>
            <div className="row-end">
              <button className="btn" onClick={onHome}>{t.game.home}</button>
              {game.daily
                ? rankingsOn && <button className="btn primary" onClick={onLeaderboard}>{t.game.winRanking}</button>
                : <button className="btn primary" onClick={onNext}>{t.game.winNext}</button>}
            </div>
          </div>
        </div>
      )}

      {preview && (
        <div className="scrim">
          <AdPreview onDone={preview} />
        </div>
      )}

      {!blocked && !game.won && tour && (
        <Coach steps={tourSteps(tour)} onDone={() => { markTut(tour); setTour(null); }} />
      )}
    </div>
  );
}

function AdPreview({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const [left, setLeft] = useState(3);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return (
    <div className="dialog ad-preview" role="dialog" aria-modal="true" aria-labelledby="adp-title">
      <div className="ad-box" aria-hidden="true">AD</div>
      <h3 id="adp-title">{t.hint.adPreview}</h3>
      <p>{t.hint.adPreviewBody}</p>
      <div className="row-end"><button className="btn primary" disabled={left > 0} onClick={onDone}>{left > 0 ? String(left) : t.common.close}</button></div>
    </div>
  );
}

/** Identifies a hint so reopening the same one does not cost another token. */
function hintKey(h: Hint): string {
  if (h.kind === 'logic') { const s = h.chain[0]; return `L${s.tech}:${JSON.stringify(s.place)}:${JSON.stringify(s.elims)}:${h.target?.cell}`; }
  if (h.kind === 'reveal') return `R${h.target.cell}`;
  return h.kind;
}

/** Ticks on its own so the rest of the game screen does not re-render every second. */
function Timer({ now, label }: { now: () => number; label: string }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="timer" aria-label={label}>{fmtTime(now())}</span>;
}

export type WinRank =
  | { kind: 'ok'; rank: number; total: number; points: number; best: boolean; pending: boolean }
  | { kind: 'guest'; rank: number; total: number }
  | { kind: 'hints' }
  | { kind: 'not' };

/** The world-ranking line on the win dialog; tapping it opens this puzzle's board. */
function WinRankCard({ r, onOpen, onSignIn }: { r: WinRank | null; onOpen: () => void; onSignIn: () => void }) {
  const { t } = useI18n();
  const G = t.game;
  if (!r) return <div className="win-rank loading" aria-hidden="true"><IconTrophy /><span>…</span></div>;
  if (r.kind === 'hints' || r.kind === 'not') {
    return <button className="win-rank quiet" onClick={onOpen}><IconTrophy /><span>{r.kind === 'hints' ? G.winRankHints : G.winRankNot}</span></button>;
  }
  if (r.kind === 'guest') {
    return (
      <div className="win-rank">
        <IconTrophy />
        <span className="wr-text"><strong>{G.winRankGuest(r.rank, r.total)}</strong>
          <span className="wr-links">
            {cloudEnabled && <button className="link" onClick={onSignIn}>{G.winRankSignIn}</button>}
            <button className="link" onClick={onOpen}>{G.winRanking}</button>
          </span>
        </span>
      </div>
    );
  }
  return (
    <button className="win-rank" onClick={onOpen}>
      <IconTrophy />
      <span className="wr-text">
        <strong>{G.winRank(r.rank, r.total)}</strong>
        <small>{[r.best ? G.winBest : '', r.points > 0 ? G.winPoints(r.points) : '', r.pending ? G.winPending : ''].filter(Boolean).join(' · ')}</small>
      </span>
      <span className="wr-go" aria-hidden="true">›</span>
    </button>
  );
}
