import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { GameScreen, type WinRank } from './ui/GameScreen';
import { Home } from './ui/Home';
import { Guide } from './ui/Guide';
import { Stats } from './ui/Stats';
import { Favorites } from './ui/Favorites';
import { Account } from './ui/Account';
import { Leaderboard } from './ui/Leaderboard';
import { SettingsSheet } from './ui/Settings';
import { GenOverlay, InstallSheet, Onboarding, TipSheet, isStandalone, type InstallEvent } from './ui/Tutorial';
import { useToast } from './ui/Toast';
import { useI18n } from './i18n';
import { titleOf } from './lib/title';
import { dailyPuzzle, decode, loadLevel, todayKey } from './data/bank';
import { levelOfPid, loadPuzzle } from './data/puzzles';
import { encodeSeed, parseCode, randomSeed } from './engine/seedCode';
import { generateSeeded } from './engine/genClient';
import { DEFAULT_SETTINGS, newGame, type Game, type Settings } from './state/game';
import { load, save } from './state/storage';
import type { Puzzle } from './engine/types';
import { loadRecords, mergeRecords, recordStart, recordWin, type Records } from './state/records';
import { loadFavs, markTut, mergeFavs, seenTut, type Fav, type TutKey } from './state/prefs';
import { initAds, interstitialAfterWin, noteWin } from './ads/ads';
import { refreshEntitlement } from './ads/iap';
import * as cloud from './cloud/cloud';
import { trackStart, trackWin } from './cloud/track';
import { isNative } from './platform';

type Screen = 'home' | 'game' | 'guide' | 'stats' | 'favorites' | 'account' | 'board';

// ---- endless prefetch: hard levels take seconds to build, so the next one is prepared while you play
interface Pre { seed: number; p: Promise<Puzzle>; cb?: (a: number) => void }
const pre = new Map<number, Pre>();
function prefetch(level: number) {
  if (pre.has(level)) return;
  const e: Pre = { seed: randomSeed(), p: Promise.resolve(null as unknown as Puzzle) };
  e.p = generateSeeded(level, e.seed, (a) => e.cb?.(a));
  e.p.catch(() => pre.delete(level));
  pre.set(level, e);
}
function takeSeed(level: number, cb: (a: number) => void): Pre {
  if (!pre.has(level)) prefetch(level);
  const e = pre.get(level)!;
  pre.delete(level);
  e.cb = cb;
  return e;
}

interface SyncData { v: 1; records: Records; favs: Fav[] }

export default function App() {
  const { t } = useI18n();
  const toast = useToast();
  const [screen, setScreen] = useState<Screen>('home');
  const [game, setGameState] = useState<Game | null>(() => load<Game | null>('game', null));
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = load<Partial<Settings>>('settings', {});
    // v2 design: selecting a cell colours only that cell; older saves get the new calm default once
    if (load<number>('settingsVer', 1) < 2) { delete saved.highlightPeers; delete saved.highlightSame; save('settingsVer', 2); }
    // v3: dark is the default look; people who never picked a theme move to it
    if (load<number>('settingsVer', 1) < 3) { if (saved.theme === 'system') delete saved.theme; save('settingsVer', 3); }
    return { ...DEFAULT_SETTINGS, ...saved };
  });
  const [records, setRecords] = useState<Records>(() => loadRecords());
  const [favs, setFavs] = useState<Fav[]>(() => loadFavs());
  const [showSettings, setShowSettings] = useState(false);
  const [back, setBack] = useState<Screen>('home');
  const [levelCounts, setLevelCounts] = useState([0, 0, 0, 0, 0, 0]);
  const [loading, setLoading] = useState(false);
  const [gen, setGen] = useState<{ level: number; attempt: number; token: number } | null>(null);
  const genToken = useRef(0);
  const [daily, setDaily] = useState<Puzzle | null>(null);
  const [tip, setTip] = useState<TutKey | null>(null);
  const [onboarding, setOnboarding] = useState(() => !seenTut('onboarding') && !load<Game | null>('game', null));
  const [install, setInstall] = useState(false);
  const installEvt = useRef<InstallEvent | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [syncedAt, setSyncedAt] = useState<number | null>(null);
  const [winRank, setWinRank] = useState<WinRank | null>(null);
  const [boardPid, setBoardPid] = useState<string | null>(null);

  // ---------------------------------------------------------------- boot
  useEffect(() => { dailyPuzzle(todayKey()).then(setDaily).catch(() => {}); }, []);
  useEffect(() => {
    Promise.all([1, 2, 3, 4, 5].map((l) => loadLevel(l).then((a) => a.length))).then((n) => setLevelCounts([0, ...n])).catch(() => {});
  }, []);
  useEffect(() => {
    void initAds();
    void refreshEntitlement();
    const onBip = (e: Event) => { e.preventDefault(); installEvt.current = e as InstallEvent; };
    window.addEventListener('beforeinstallprompt', onBip);
    return () => window.removeEventListener('beforeinstallprompt', onBip);
  }, []);
  // each guide shows once per device: it counts as seen as soon as it appears
  useEffect(() => { if (tip) markTut(tip); }, [tip]);
  useEffect(() => { if (onboarding) markTut('onboarding'); }, [onboarding]);
  useEffect(() => { if (install) markTut('install'); }, [install]);
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    const dark = settings.theme === 'dark' || (settings.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#15171c' : '#f7f5f1'));
    save('settings', settings);
  }, [settings]);

  // ---------------------------------------------------------------- accounts + sync
  const recordsRef = useRef(records); recordsRef.current = records;
  const favsRef = useRef(favs); favsRef.current = favs;
  const sync = useCallback(async (s: Session | null) => {
    if (!s) return;
    try {
      const remote = await cloud.pullState<SyncData>();
      const r = remote?.records ? mergeRecords(recordsRef.current, remote.records) : recordsRef.current;
      const f = remote?.favs ? mergeFavs(favsRef.current, remote.favs) : favsRef.current;
      setRecords(r); setFavs(f);
      await cloud.pushState(s.user.id, { v: 1, records: r, favs: f } satisfies SyncData);
      setSyncedAt(Date.now());
    } catch { /* offline: try again next time */ }
  }, []);
  const push = useCallback((r: Records, f: Fav[]) => {
    if (!session) return;
    cloud.pushState(session.user.id, { v: 1, records: r, favs: f } satisfies SyncData).then(() => setSyncedAt(Date.now())).catch(() => {});
  }, [session]);
  useEffect(() => {
    if (!cloud.cloudEnabled) return;
    let uid: string | null = null;
    const apply = (s: Session | null) => {
      setSession(s);
      if (s && s.user.id !== uid) { uid = s.user.id; void sync(s); void refreshEntitlement(s.user.id); }
      if (!s) uid = null;
    };
    cloud.getSession().then(apply).catch(() => {});
    void cloud.listenDeepLinks();
    return cloud.onAuth(apply);
  }, [sync]);

  // ---------------------------------------------------------------- starting puzzles
  const setGame = useCallback((f: (g: Game) => Game) => setGameState((g) => (g ? f(g) : g)), []);
  const persist = useCallback((g: Game) => save('game', g), []);

  const start = (g: Game) => {
    setGameState(g);
    save('game', g);
    setRecords((r) => recordStart(r, g.level));
    setScreen('game');
    setWinRank(null);
    if (session) void cloud.startRun(g.pid).catch(() => {});
    trackStart(g.pid, g.level);
  };

  const generating = async (level: number, run: (cb: (a: number) => void) => Promise<Puzzle>) => {
    const token = ++genToken.current;
    setGen({ level, attempt: 0, token });
    try {
      const p = await run((a) => setGen((g) => (g && g.token === token ? { ...g, attempt: a } : g)));
      if (genToken.current !== token) return null; // cancelled
      return p;
    } catch {
      if (genToken.current === token) toast(t.gen.failed);
      return null;
    } finally {
      setGen((g) => (g && g.token === token ? null : g));
    }
  };

  const startLevel = async (level: number) => {
    setLoading(true);
    try {
      const list = await loadLevel(level);
      let idx = list.findIndex((_, k) => !records.done[`L${level}-${k + 1}`]);
      if (idx < 0) idx = Math.floor(Math.random() * list.length);
      start(newGame(decode(`L${level}-${idx + 1}`, list[idx])));
    } finally { setLoading(false); }
  };

  const startEndless = async (level: number) => {
    if (!seenTut('endless')) setTip('endless');
    const p = await generating(level, (cb) => takeSeed(level, cb).p);
    if (!p) return;
    start(newGame(p));
    if (level >= 3) setTimeout(() => prefetch(level), 1500);
  };

  const startPid = async (pid: string) => {
    if (pid.startsWith('S-')) {
      const p = await generating(Number(pid[3]), (cb) => loadPuzzle(pid, cb));
      if (p) start(newGame(p));
      return;
    }
    setLoading(true);
    try {
      const p = await loadPuzzle(pid);
      start(newGame(p, pid.startsWith('D-') ? pid.slice(2) : undefined));
    } catch { toast(t.gen.failed); } finally { setLoading(false); }
  };

  const startCode = (code: string): boolean => {
    const c = parseCode(code);
    if (!c) return false;
    const pid = 'S-' + encodeSeed(c.level, c.seed);
    if (game && game.pid === pid && !game.won) setScreen('game');
    else void startPid(pid);
    return true;
  };

  const startFav = (f: Fav) => {
    if (game && game.pid === f.pid && !game.won) { setScreen('game'); return; }
    if (f.raw) start(newGame(decode(f.pid, f.raw), f.pid.startsWith('D-') ? f.pid.slice(2) : undefined));
    else void startPid(f.pid);
  };

  const startDaily = async () => {
    const key = todayKey();
    if (!seenTut('daily')) setTip('daily');
    if (game && game.daily === key && !game.won) { setScreen('game'); return; }
    setLoading(true);
    try { start(newGame(await dailyPuzzle(key), key)); } finally { setLoading(false); }
  };

  // shared links: #p-A3-7Q4M-9XTZ-K opens that endless puzzle, #daily opens today's
  useEffect(() => {
    const open = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      if (!h) return;
      if (h.startsWith('p-') && startCode(h.slice(2))) { setOnboarding(false); history.replaceState(null, '', location.pathname + location.search); }
      else if (h === 'daily') { setOnboarding(false); void startDaily(); history.replaceState(null, '', location.pathname + location.search); }
      else if (/^play-[1-5]$/.test(h)) { setOnboarding(false); void startLevel(Number(h[5])); history.replaceState(null, '', location.pathname + location.search); }
    };
    try { open(); } catch { /* sandboxed */ }
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------------------------------------------------------------- winning
  const onWin = (g: Game) => {
    noteWin();
    const r = recordWin(records, g);
    setRecords(r);
    push(r, favs);
    trackWin(g.pid, g.level);
    void rankWin(g);
  };
  // world ranking for the finished run: submit when signed in, otherwise show where it would land
  const rankWin = async (g: Game) => {
    if (!cloud.rankingsOn) return;
    if (g.hints > 0) { setWinRank({ kind: 'hints' }); return; }
    try {
      if (session) {
        const r = await cloud.submitRun(g.pid, g.elapsed, g.hints, g.mistakes, g.solution);
        cloud.invalidateBoards();
        if (r.status === 'ok') setWinRank({ kind: 'ok', rank: r.rank, total: r.total, points: r.points, best: r.improved && !r.first, pending: r.pending });
        else if (r.status === 'hints') setWinRank({ kind: 'hints' });
        else setWinRank({ kind: 'not' });
      } else {
        const r = await cloud.rankFor(g.pid, g.elapsed);
        setWinRank({ kind: 'guest', rank: r.rank, total: r.total });
      }
    } catch { /* offline: no ranking line */ }
  };
  const afterWin = async (then: () => void) => {
    await interstitialAfterWin();
    then();
    const wins = Object.keys(records.done).length;
    if (!isNative && !isStandalone() && wins >= 2 && !seenTut('install')) setTimeout(() => setInstall(true), 600);
  };
  const nextPuzzle = (g: Game) => {
    if (g.pid.startsWith('S-')) void startEndless(g.level);
    else void startLevel(g.level);
  };

  const onFavsChange = (f: Fav[]) => { setFavs(f); push(records, f); };
  const go = (s: Screen) => { setBack(screen); setScreen(s); };
  const today = todayKey();

  return (
    <div className="app">
      {screen === 'home' && (
        <Home
          saved={game} daily={daily} records={records} levelCounts={levelCounts} favCount={favs.length}
          signedIn={!!session}
          onContinue={() => setScreen('game')}
          onLevel={startLevel} onDaily={startDaily} onEndless={startEndless} onCode={startCode}
          onGuide={() => go('guide')} onStats={() => go('stats')} onFavorites={() => go('favorites')}
          onAccount={() => go('account')} onRanking={() => { setBoardPid(null); go('board'); }} onSettings={() => setShowSettings(true)}
          onInstall={!isNative && !isStandalone() ? () => setInstall(true) : undefined}
        />
      )}
      {screen === 'game' && game && (
        <GameScreen
          key={game.pid + ':' + game.started}
          game={game} setGame={setGame} settings={settings} title={titleOf(game, t)}
          fav={favs.some((f) => f.pid === game.pid)}
          favs={favs} onFavs={onFavsChange} blocked={!!tip || onboarding || install || !!gen}
          onExit={() => setScreen('home')}
          onWin={onWin}
          onHome={() => void afterWin(() => setScreen('home'))}
          onNext={() => void afterWin(() => nextPuzzle(game))}
          winRank={winRank}
          onLeaderboard={() => { setBoardPid(game.pid); if (game.won) void afterWin(() => go('board')); else go('board'); }}
          onSignIn={() => void afterWin(() => go('account'))}
          onOpenSettings={() => setShowSettings(true)}
          onOpenGuide={() => go('guide')}
          persist={persist}
        />
      )}
      {screen === 'guide' && <Guide onBack={() => setScreen(back)} onReplay={() => { setOnboarding(true); }} />}
      {screen === 'stats' && <Stats records={records} onBack={() => setScreen('home')} />}
      {screen === 'favorites' && (
        <Favorites favs={favs} records={records} onChange={onFavsChange} onPlay={startFav} onBack={() => setScreen('home')} />
      )}
      {screen === 'account' && (
        <Account session={session} syncedAt={syncedAt} onSync={() => sync(session)} onBack={() => setScreen(back === 'account' ? 'home' : back)} />
      )}
      {screen === 'board' && (
        <Leaderboard pid={boardPid ?? 'D-' + today}
          puzzleTitle={boardPid ? titleOf({ pid: boardPid, level: levelOfPid(boardPid), daily: boardPid.startsWith('D-') ? boardPid.slice(2) : undefined }, t) : t.game.titleDaily}
          session={session} onSignIn={() => go('account')} onBack={() => setScreen(back === 'board' ? 'home' : back)} />
      )}

      {showSettings && <SettingsSheet s={settings} onChange={setSettings} onClose={() => setShowSettings(false)}
        onReplayTutorials={() => { setShowSettings(false); setOnboarding(true); }} />}
      {gen && <GenOverlay level={gen.level} attempt={gen.attempt} onCancel={() => { genToken.current++; setGen(null); }} />}
      {loading && <div className="loading" role="status">{t.common.loading}</div>}
      {tip && (tip === 'daily' || tip === 'endless') && (
        <TipSheet slides={t.tut[tip]} onDone={() => { markTut(tip); setTip(null); }} />
      )}
      {onboarding && (
        <Onboarding
          onStart={() => { markTut('onboarding'); setOnboarding(false); void startLevel(1); }}
          onSkip={() => { markTut('onboarding'); setOnboarding(false); }}
        />
      )}
      {install && <InstallSheet evt={installEvt.current} onClose={() => { markTut('install'); setInstall(false); }} />}
    </div>
  );
}
