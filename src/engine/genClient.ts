import type { Puzzle } from './types';

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, { resolve: (p: Puzzle) => void; reject: (e: Error) => void; progress?: (a: number) => void }>();

function getWorker(): Worker | null {
  if (worker) return worker;
  try {
    worker = new Worker(new URL('./gen.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      const { id, puzzle, progress, error } = e.data;
      const p = pending.get(id);
      if (!p) return;
      if (progress !== undefined) { p.progress?.(progress); return; }
      pending.delete(id);
      if (puzzle) p.resolve(puzzle); else p.reject(new Error(error));
    };
    worker.onerror = () => { worker = null; };
  } catch { worker = null; }
  return worker;
}

/** Generate a seeded puzzle off the main thread (falls back to the main thread if workers are unavailable). */
export function generateSeeded(level: number, seed: number, progress?: (attempt: number) => void): Promise<Puzzle> {
  const w = getWorker();
  if (!w) {
    return new Promise((resolve, reject) => setTimeout(async () => {
      try { const { puzzleFromSeed } = await import('./seed'); resolve(puzzleFromSeed(level, seed, progress)); } catch (e) { reject(e as Error); }
    }, 30));
  }
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, progress });
    w.postMessage({ level, seed, id });
  });
}
