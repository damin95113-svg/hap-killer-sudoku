export interface Cage {
  id: number;
  cells: number[];
  sum: number;
}

export interface Puzzle {
  id: string;
  /** 1..5 */
  level: number;
  /** Fine-grained difficulty score used for ordering inside a level. */
  score: number;
  cages: Cage[];
  /** 81 digits */
  solution: number[];
  /** Technique ids needed by the reference logical solve, hardest first. */
  techniques: string[];
}

export type CellDigit = { cell: number; digit: number };
