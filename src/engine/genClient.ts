import type { Puzzle } from './types';

let worker: Worker | null = null;
let nextId = 1;
interface Job { level: number; seed: number; resolve: (p: Puzzle) => void; reject: (e: Error) => void; progress?: (a: number) => void }
const pending = new Map<number, Job>();
let broken = false;

function onMain(job: Job) {
  setTimeout(async () => {
    try { const { puzzleFromSeed } = await import('./seed'); job.resolve(puzzleFromSeed(job.level, job.seed, job.progress)); } catch (e) { job.reject(e as Error); }
  }, 30);
}

function getWorker(): Worker | null {
  if (worker || broken) return worker;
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
    // e.g. blocked by a sandbox's CSP: finish every queued job on the main thread instead
    worker.onerror = () => {
      broken = true; worker = null;
      const jobs = [...pending.values()];
      pending.clear();
      jobs.forEach(onMain);
    };
  } catch { worker = null; }
  return worker;
}

/** Generate a seeded puzzle off the main thread (falls back to the main thread if workers are unavailable). */
export function generateSeeded(level: number, seed: number, progress?: (attempt: number) => void): Promise<Puzzle> {
  const w = getWorker();
  return new Promise((resolve, reject) => {
    const job: Job = { level, seed, resolve, reject, progress };
    if (!w) { onMain(job); return; }
    const id = nextId++;
    pending.set(id, job);
    w.postMessage({ level, seed, id });
  });
}
