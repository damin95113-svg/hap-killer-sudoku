import { rowOf, colOf } from '../../engine/core';
import type { RegionRef, Step, EqInfo } from '../../engine/logic';
import { comboList, dl, groupElims, type HintLang } from './common';

const cell = (i: number) => `R${rowOf(i) + 1}C${colOf(i) + 1}`;
const cells = (cs: number[]) => cs.map(cell).join(', ');
const house = (h: number) => (h < 9 ? `row ${h + 1}` : h < 18 ? `column ${h - 8}` : `box ${h - 17}`);
const range = (ids: number[]) => (ids.length === 1 ? `${ids[0] + 1}` : `${ids[0] + 1}–${ids[ids.length - 1] + 1}`);
const region = (r: RegionRef) =>
  r.kind === 'box' ? `box ${r.ids[0] + 1}` : r.kind === 'rows' ? `row${r.ids.length > 1 ? 's' : ''} ${range(r.ids)}`
    : r.kind === 'cols' ? `column${r.ids.length > 1 ? 's' : ''} ${range(r.ids)}` : `boxes ${r.ids.map((b) => b + 1).join(', ')}`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const combos = (ms: number[]) => comboList(ms, (n) => `and ${n} more`);
const digits = (d: number[] | number) => dl(d, ', ');
const elims = (s: Step) => {
  const g = groupElims(s.elims).map(([c, ds]) => `${cell(c)} (${dl(ds)})`);
  return g.length > 5 ? `Remove: ${g.slice(0, 5).join(', ')} and ${g.length - 5} more cells.` : `Remove: ${g.join(', ')}.`;
};
function eqText(r: RegionRef, e: EqInfo) {
  const p: string[] = [];
  p.push(`${cap(region(r))} add${r.ids.length > 1 || r.kind === 'boxes' ? '' : 's'} up to ${e.total}${e.houses > 1 ? ` (45×${e.houses})` : ''}.`);
  p.push(e.insideCount ? `The cages fully inside sum to ${e.insideSum}.` : 'No cage lies fully inside.');
  if (e.outCount) p.push(`Adding the whole straddling cage${e.outCount > 1 ? 's' : ''} (${e.outSum}) overshoots by the cells sticking out (outies).`);
  if (e.hasInnies) p.push('The straddling cells inside the region (innies) make up the rest.');
  if (e.placed.length) p.push(`Placed digits ${e.placed.join(', ')} are taken into account.`);
  return p.join(' ');
}

export const en: HintLang = {
  cell,
  tech: {
    nakedSingle: 'Naked single', hiddenSingle: 'Hidden single', cageLastCell: 'Last cell in cage', rule45: 'Rule of 45',
    cageCombo: 'Cage combinations', uniqueCombo: 'Unique combination', cageInHouse: 'Cage owns its digits',
    rule45multi: 'Rule of 45 (multiple houses)', cageComboFull: 'Combination placement', lockedCandidates: 'Pointing & claiming',
    cagePointing: 'Cage must-have digit', nakedPair: 'Naked pair', hiddenPair: 'Hidden pair', nakedTriple: 'Naked triple',
    hiddenTriple: 'Hidden triple', rule45sum: 'Rule of 45: sum / difference', cageConflict: 'Cage clash',
    xWing: 'X-Wing', swordfish: 'Swordfish', xyWing: 'XY-Wing',
  },
  render(s) {
    const m = s.m;
    const t = en.tech[s.tech];
    switch (m.k) {
      case 'nakedSingle':
        return { title: t, nudge: 'One cell has a single candidate left.', detail: `${cell(m.cell)} can only be ${m.d}: every other digit is already used in its row, column, box or cage, or has been eliminated.` };
      case 'hiddenSingle':
        return { title: t, nudge: `Look where ${m.d} can go in ${house(m.house)}.`, detail: `${cap(house(m.house))} needs every digit once, and ${m.d} fits only in ${cell(m.cell)}. So ${cell(m.cell)} = ${m.d}.` };
      case 'cageLastCell':
        return { title: t, nudge: 'A cage has just one empty cell.', detail: m.others.length
          ? `The ${m.sum}-cage already holds ${m.others.join(', ')}. The last cell is ${m.sum} − ${m.others.join(' − ')} = ${m.d}.`
          : `This one-cell cage sums to ${m.sum}, so ${cell(m.cell)} = ${m.d}.` };
      case 'cageCombo':
        return {
          title: m.unique ? en.tech.uniqueCombo : t,
          nudge: m.unique ? 'One cage can be made in only one way.' : 'Work out which combinations fit a cage.',
          detail: `${m.partial ? `The remaining ${m.n} cells of the ${m.sum}-cage add up to ${m.rem}.` : `This is a ${m.n}-cell cage summing to ${m.sum}.`} With distinct digits the only combination${m.combos.length > 1 ? 's are' : ' is'} ${combos(m.combos)}, so these cells can only hold ${digits(m.union)}. ${elims(s)}`,
        };
      case 'cageInHouse':
        return { title: t, nudge: `Check which digits the cage inside ${house(m.house)} must use.`,
          detail: `Every combination of the ${m.sum}-cage (${combos(m.combos)}) contains ${digits(m.req)}. All its empty cells are in ${house(m.house)}, so no other cell there can hold ${digits(m.req)}. ${elims(s)}` };
      case 'rule45':
        return { title: t, nudge: `Apply the rule of 45 to ${region(m.region)}: one ${m.outie ? 'outie (a cell sticking out)' : 'innie (a straddling cell inside)'} is fixed.`,
          detail: `${eqText(m.region, m.eq)} So ${cell(m.cell)} = ${m.calc} = ${m.d}.` };
      case 'rule45sum': {
        const lhs = m.terms.map((x, k) => `${k ? (x.coef > 0 ? ' + ' : ' − ') : ''}${cell(x.cell)}`).join('');
        return { title: t, nudge: `The rule of 45 on ${region(m.region)} gives a ${m.allPlus ? 'sum' : 'difference'} condition on ${m.terms.length} cells.`,
          detail: `${eqText(m.region, m.eq)} Equation: ${lhs} = ${m.c}. Fitting the candidates to it (cells sharing a row, column, box or cage must differ) rules some out. ${elims(s)}` };
      }
      case 'cageComboFull':
        return { title: t, nudge: "Fit a cage's combinations against each cell's candidates.",
          detail: `With the current candidates, the ${m.n} empty cells of the ${m.sum}-cage can only be filled by ${combos(m.combos)}. Trying every placement, some candidates are never used. ${elims(s)}` };
      case 'lockedCandidates':
        return { title: t, nudge: `Look where ${m.d} can go in ${house(m.house)}.`,
          detail: `In ${house(m.house)}, ${m.d} must go in ${cells(m.cells)}. They all lie in ${house(m.house2)} too, so ${m.d} can't appear elsewhere in ${house(m.house2)}. ${elims(s)}` };
      case 'cagePointing':
        return { title: t, nudge: `The ${m.sum}-cage must contain a certain digit.`,
          detail: `Every combination of the ${m.sum}-cage (${combos(m.combos)}) contains ${m.d}. Inside the cage, ${m.d} can only go in ${cells(m.cells)}, all in ${house(m.house)}. So ${m.d} is ruled out from the rest of ${house(m.house)}. ${elims(s)}` };
      case 'nakedSubset': {
        const u = 'house' in m.unit ? house(m.unit.house) : `the ${m.unit.cageSum}-cage`;
        return { title: t, nudge: `Find ${m.n} cells in ${u} that share the same ${m.n} candidates.`,
          detail: `${cells(m.cells)} only have candidates ${digits(m.digits)}. ${m.n} cells, ${m.n} digits: they share them out, so remove ${digits(m.digits)} from the other cells of ${u}. ${elims(s)}` };
      }
      case 'hiddenSubset':
        return { title: t, nudge: `Look where ${digits(m.digits)} can go in ${house(m.house)}.`,
          detail: `In ${house(m.house)}, digits ${digits(m.digits)} fit only in ${cells(m.cells)}. ${m.n} digits fill those ${m.n} cells, so their other candidates can go. ${elims(s)}` };
      case 'cageConflict':
        return { title: t, nudge: `Compare two cages that share ${house(m.house)}.`,
          detail: `The ${m.sumA}-cage and the ${m.sumB}-cage both sit in ${house(m.house)}, so they can't share digits. Only ${combos(m.combosA)} of the ${m.sumA}-cage can coexist with a combination of the ${m.sumB}-cage (${combos(m.combosB)}). ${elims(s)}` };
      case 'fish': {
        const L = m.byRow ? 'row' : 'column', C = m.byRow ? 'column' : 'row';
        const ls = m.lines.map((x) => x + 1).join(', '), cs = m.cover.map((x) => x + 1).join(', ');
        return { title: t, nudge: `${m.d} is confined to the same ${m.n} ${C}s in ${m.n} ${L}s.`,
          detail: `In ${L}s ${ls}, ${m.d} can only sit in ${C}s ${cs}. Each of those ${L}s needs a ${m.d}, so they claim the ${m.d}s of ${C}s ${cs}. Remove ${m.d} from the rest of those ${C}s. ${elims(s)}` };
      }
      case 'xyWing':
        return { title: t, nudge: 'Three two-candidate cells form a wing.',
          detail: `Pivot ${cell(m.p)} (${m.x}·${m.y}), wings ${cell(m.a)} (${m.x}·${m.z}) and ${cell(m.b)} (${m.y}·${m.z}). If the pivot is ${m.x}, ${cell(m.a)} = ${m.z}; if it is ${m.y}, ${cell(m.b)} = ${m.z}. Either way a wing is ${m.z}, so remove ${m.z} from cells that see both wings. ${elims(s)}` };
    }
  },
};
