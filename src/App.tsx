import { useCallback, useEffect, useState } from 'react';
import { GameScreen } from './ui/GameScreen';
import { Home } from './ui/Home';
import { Guide } from './ui/Guide';
import { Stats } from './ui/Stats';
import { SettingsSheet } from './ui/Settings';
import { dailyPuzzle, decode, loadLevel, LEVEL_NAMES, todayKey } from './data/bank';
import { DEFAULT_SETTINGS, newGame, type Game, type Settings } from './state/game';
import { load, save } from './state/storage';
import type { Puzzle } from './engine/types';
import { loadRecords, recordStart, recordWin, type Records } from './state/records';

type Screen = 'home' | 'game' | 'guide' | 'stats';
const LEVEL_SIZES = [0, 0, 0, 0, 0, 0];

function titleOf(g: Game) {
  return g.daily ? '오늘의 퍼즐' : `${LEVEL_NAMES[g.level]} #${g.pid.split('-')[1]}`;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>(() => (load<Game | null>('game', null)?.won === false ? 'home' : 'home'));
  const [game, setGameState] = useState<Game | null>(() => load<Game | null>('game', null));
  const [settings, setSettings] = useState<Settings>(() => ({ ...DEFAULT_SETTINGS, ...load<Partial<Settings>>('settings', {}) }));
  const [records, setRecords] = useState<Records>(() => loadRecords());
  const [showSettings, setShowSettings] = useState(false);
  const [guideFrom, setGuideFrom] = useState<Screen>('home');
  const [levelCounts, setLevelCounts] = useState(LEVEL_SIZES);
  const [loading, setLoading] = useState(false);
  const [daily, setDaily] = useState<Puzzle | null>(null);
  useEffect(() => { dailyPuzzle(todayKey()).then(setDaily).catch(() => {}); }, []);

  useEffect(() => {
    Promise.all([1, 2, 3, 4, 5].map((l) => loadLevel(l).then((a) => a.length))).then((n) => setLevelCounts([0, ...n])).catch(() => {});
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    save('settings', settings);
  }, [settings]);

  const setGame = useCallback((f: (g: Game) => Game) => setGameState((g) => (g ? f(g) : g)), []);
  const persist = useCallback((g: Game) => save('game', g), []);

  const start = (g: Game) => {
    setGameState(g);
    save('game', g);
    setRecords((r) => recordStart(r, g.level));
    setScreen('game');
  };

  const startLevel = async (level: number) => {
    setLoading(true);
    try {
      const list = await loadLevel(level);
      const done = records.done;
      // next unsolved in order (bank is sorted easy -> hard inside a level); wrap around
      let idx = list.findIndex((_, k) => !done[`L${level}-${k + 1}`]);
      if (idx < 0) idx = Math.floor(Math.random() * list.length);
      start(newGame(decode(`L${level}-${idx + 1}`, list[idx])));
    } finally { setLoading(false); }
  };

  const startDaily = async () => {
    const key = todayKey();
    if (game && game.daily === key && !game.won) { setScreen('game'); return; }
    setLoading(true);
    try { start(newGame(await dailyPuzzle(key), key)); } finally { setLoading(false); }
  };

  const onWin = (g: Game) => setRecords((r) => recordWin(r, g));

  return (
    <div className="app">
      {screen === 'home' && (
        <Home
          saved={game} daily={daily} records={records} levelCounts={levelCounts}
          onContinue={() => setScreen('game')}
          onLevel={startLevel} onDaily={startDaily}
          onGuide={() => { setGuideFrom('home'); setScreen('guide'); }}
          onStats={() => setScreen('stats')}
          onSettings={() => setShowSettings(true)}
        />
      )}
      {screen === 'game' && game && (
        <GameScreen
          key={game.pid + ':' + game.started}
          game={game} setGame={setGame} settings={settings} title={titleOf(game)}
          onExit={() => setScreen('home')}
          onWin={onWin}
          onNext={() => startLevel(game.level)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenGuide={() => { setGuideFrom('game'); setScreen('guide'); }}
          persist={persist}
        />
      )}
      {screen === 'guide' && <Guide onBack={() => setScreen(guideFrom)} />}
      {screen === 'stats' && <Stats records={records} onBack={() => setScreen('home')} />}
      {showSettings && <SettingsSheet s={settings} onChange={setSettings} onClose={() => setShowSettings(false)} />}
      {loading && <div className="loading" role="status">퍼즐을 불러오는 중…</div>}
    </div>
  );
}
