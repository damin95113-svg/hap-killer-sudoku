import type { Dict } from '../i18n/ui/en';

export function titleOf(g: { pid: string; level: number; daily?: string }, t: Dict) {
  if (g.daily) return t.game.titleDaily;
  if (g.pid.startsWith('S-')) return t.game.titleSeed(t.levels[g.level]);
  if (g.pid.startsWith('D-')) return `${t.game.titleDaily} ${g.pid.slice(2).replace(/-/g, '.')}`;
  return t.game.titleBank(t.levels[g.level], g.pid.split('-')[1]);
}
