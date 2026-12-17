import { puzzleFromSeed } from './seed';
self.onmessage = (e: MessageEvent<{ level: number; seed: number; id: number }>) => {
  const { level, seed, id } = e.data;
  try {
    const p = puzzleFromSeed(level, seed, (a) => { if (a % 2 === 0) (self as unknown as Worker).postMessage({ id, progress: a }); });
    (self as unknown as Worker).postMessage({ id, puzzle: p });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) });
  }
};
