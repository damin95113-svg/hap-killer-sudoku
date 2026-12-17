import { rowOf, colOf } from '../../engine/core';
import type { RegionRef, Step, EqInfo } from '../../engine/logic';
import { comboList, dl, groupElims, type HintLang } from './common';

const cell = (i: number) => `Z${rowOf(i) + 1}S${colOf(i) + 1}`;
const cells = (cs: number[]) => cs.map(cell).join(', ');
const house = (h: number) => (h < 9 ? `Zeile ${h + 1}` : h < 18 ? `Spalte ${h - 8}` : `Box ${h - 17}`);
const range = (ids: number[]) => (ids.length === 1 ? `${ids[0] + 1}` : `${ids[0] + 1}–${ids[ids.length - 1] + 1}`);
const region = (r: RegionRef) =>
  r.kind === 'box' ? `Box ${r.ids[0] + 1}` : r.kind === 'rows' ? `Zeile${r.ids.length > 1 ? 'n' : ''} ${range(r.ids)}`
    : r.kind === 'cols' ? `Spalte${r.ids.length > 1 ? 'n' : ''} ${range(r.ids)}` : `Boxen ${r.ids.map((b) => b + 1).join(', ')}`;
const combos = (ms: number[]) => comboList(ms, (n) => `und ${n} weitere`);
const digits = (d: number[] | number) => dl(d, ', ');
const cage = (sum: number) => `${sum}er-Käfig`;
const elims = (s: Step) => {
  const g = groupElims(s.elims).map(([c, ds]) => `${cell(c)} (${dl(ds)})`);
  return g.length > 5 ? `Streichen: ${g.slice(0, 5).join(', ')} und ${g.length - 5} weitere Felder.` : `Streichen: ${g.join(', ')}.`;
};
function eqText(r: RegionRef, e: EqInfo) {
  const p: string[] = [];
  const plural = r.ids.length > 1 || r.kind === 'boxes';
  p.push(`${region(r)} ${plural ? 'ergeben' : 'ergibt'} ${e.total}${e.houses > 1 ? ` (45×${e.houses})` : ''}.`);
  p.push(e.insideCount ? `Die Käfige ganz darin ergeben ${e.insideSum}.` : 'Kein Käfig liegt ganz darin.');
  if (e.outCount) p.push(`Zählt man ${e.outCount > 1 ? 'die überstehenden Käfige' : 'den überstehenden Käfig'} ganz dazu (${e.outSum}), ist man um die herausragenden Felder (Outies) zu hoch.`);
  if (e.hasInnies) p.push('Den Rest bilden die hineinragenden Felder (Innies).');
  if (e.placed.length) p.push(`Die gesetzten Ziffern ${e.placed.join(', ')} sind berücksichtigt.`);
  return p.join(' ');
}

export const de: HintLang = {
  cell,
  tech: {
    nakedSingle: 'Nackter Einer', hiddenSingle: 'Versteckter Einer', cageLastCell: 'Letztes Feld im Käfig', rule45: '45er-Regel',
    cageCombo: 'Käfigkombinationen', uniqueCombo: 'Eindeutige Kombination', cageInHouse: 'Käfig besitzt seine Ziffern',
    rule45multi: '45er-Regel (mehrere Einheiten)', cageComboFull: 'Kombinationen platzieren', lockedCandidates: 'Pointing & Claiming',
    cagePointing: 'Pflichtziffer des Käfigs', nakedPair: 'Nacktes Paar', hiddenPair: 'Verstecktes Paar', nakedTriple: 'Nackter Dreier',
    hiddenTriple: 'Versteckter Dreier', rule45sum: '45er-Regel: Summe / Differenz', cageConflict: 'Käfigkonflikt',
    xWing: 'X-Wing', swordfish: 'Swordfish', xyWing: 'XY-Wing',
  },
  render(s) {
    const m = s.m;
    const t = de.tech[s.tech];
    switch (m.k) {
      case 'nakedSingle':
        return { title: t, nudge: 'Ein Feld hat nur noch einen Kandidaten.', detail: `${cell(m.cell)} kann nur ${m.d} sein: Jede andere Ziffer ist in Zeile, Spalte, Box oder Käfig schon vergeben oder gestrichen.` };
      case 'hiddenSingle':
        return { title: t, nudge: `Schau, wo die ${m.d} in ${house(m.house)} hinpasst.`, detail: `${house(m.house)} braucht jede Ziffer einmal, und die ${m.d} passt nur in ${cell(m.cell)}. Also ${cell(m.cell)} = ${m.d}.` };
      case 'cageLastCell':
        return { title: t, nudge: 'Ein Käfig hat nur noch ein leeres Feld.', detail: m.others.length
          ? `Der ${cage(m.sum)} enthält schon ${m.others.join(', ')}. Das letzte Feld ist ${m.sum} − ${m.others.join(' − ')} = ${m.d}.`
          : `Dieser Einzelfeld-Käfig ergibt ${m.sum}, also ${cell(m.cell)} = ${m.d}.` };
      case 'cageCombo':
        return {
          title: m.unique ? de.tech.uniqueCombo : t,
          nudge: m.unique ? 'Ein Käfig lässt sich nur auf eine Weise bilden.' : 'Finde heraus, welche Kombinationen in einen Käfig passen.',
          detail: `${m.partial ? `Die restlichen ${m.n} Felder des ${cage(m.sum)}s ergeben ${m.rem}.` : `Das ist ein ${m.n}-Felder-Käfig mit Summe ${m.sum}.`} Mit verschiedenen Ziffern ${m.combos.length > 1 ? 'gehen nur' : 'geht nur'} ${combos(m.combos)}, also können diese Felder nur ${digits(m.union)} enthalten. ${elims(s)}`,
        };
      case 'cageInHouse':
        return { title: t, nudge: `Prüfe, welche Ziffern der Käfig in ${house(m.house)} enthalten muss.`,
          detail: `Jede Kombination des ${cage(m.sum)}s (${combos(m.combos)}) enthält ${digits(m.req)}. Alle seine leeren Felder liegen in ${house(m.house)}, also kann dort kein anderes Feld ${digits(m.req)} enthalten. ${elims(s)}` };
      case 'rule45':
        return { title: t, nudge: `Wende die 45er-Regel auf ${region(m.region)} an: ein ${m.outie ? 'Outie (herausragendes Feld)' : 'Innie (hineinragendes Feld)'} steht fest.`,
          detail: `${eqText(m.region, m.eq)} Also ${cell(m.cell)} = ${m.calc} = ${m.d}.` };
      case 'rule45sum': {
        const lhs = m.terms.map((x, k) => `${k ? (x.coef > 0 ? ' + ' : ' − ') : ''}${cell(x.cell)}`).join('');
        return { title: t, nudge: `Die 45er-Regel auf ${region(m.region)} liefert eine ${m.allPlus ? 'Summen' : 'Differenz'}bedingung für ${m.terms.length} Felder.`,
          detail: `${eqText(m.region, m.eq)} Gleichung: ${lhs} = ${m.c}. Passt man die Kandidaten an (Felder in gleicher Zeile, Spalte, Box oder gleichem Käfig unterscheiden sich), fallen einige weg. ${elims(s)}` };
      }
      case 'cageComboFull':
        return { title: t, nudge: 'Gleiche die Kombinationen eines Käfigs mit den Kandidaten jedes Feldes ab.',
          detail: `Mit den aktuellen Kandidaten lassen sich die ${m.n} leeren Felder des ${cage(m.sum)}s nur mit ${combos(m.combos)} füllen. Probiert man jede Platzierung, werden manche Kandidaten nie benutzt. ${elims(s)}` };
      case 'lockedCandidates':
        return { title: t, nudge: `Schau, wo die ${m.d} in ${house(m.house)} hinpasst.`,
          detail: `In ${house(m.house)} muss die ${m.d} in ${cells(m.cells)} stehen. Diese liegen alle auch in ${house(m.house2)}, also kann die ${m.d} sonst nirgends in ${house(m.house2)} stehen. ${elims(s)}` };
      case 'cagePointing':
        return { title: t, nudge: `Der ${cage(m.sum)} muss eine bestimmte Ziffer enthalten.`,
          detail: `Jede Kombination des ${cage(m.sum)}s (${combos(m.combos)}) enthält die ${m.d}. Im Käfig kann die ${m.d} nur in ${cells(m.cells)} stehen, alle in ${house(m.house)}. Also ist die ${m.d} im Rest von ${house(m.house)} ausgeschlossen. ${elims(s)}` };
      case 'nakedSubset': {
        const u = 'house' in m.unit ? house(m.unit.house) : `dem ${cage(m.unit.cageSum)}`;
        return { title: t, nudge: `Finde ${m.n} Felder in ${u} mit denselben ${m.n} Kandidaten.`,
          detail: `${cells(m.cells)} haben nur die Kandidaten ${digits(m.digits)}. ${m.n} Felder, ${m.n} Ziffern: Sie teilen sie unter sich auf, also streiche ${digits(m.digits)} aus den übrigen Feldern von ${u}. ${elims(s)}` };
      }
      case 'hiddenSubset':
        return { title: t, nudge: `Schau, wo ${digits(m.digits)} in ${house(m.house)} hinpassen.`,
          detail: `In ${house(m.house)} passen ${digits(m.digits)} nur in ${cells(m.cells)}. ${m.n} Ziffern füllen diese ${m.n} Felder, ihre anderen Kandidaten fallen weg. ${elims(s)}` };
      case 'cageConflict':
        return { title: t, nudge: `Vergleiche zwei Käfige, die sich ${house(m.house)} teilen.`,
          detail: `Der ${cage(m.sumA)} und der ${cage(m.sumB)} liegen beide in ${house(m.house)} und können keine Ziffer teilen. Nur ${combos(m.combosA)} des ${cage(m.sumA)}s vertragen sich mit einer Kombination des ${cage(m.sumB)}s (${combos(m.combosB)}). ${elims(s)}` };
      case 'fish': {
        const L = m.byRow ? 'Zeilen' : 'Spalten', C = m.byRow ? 'Spalten' : 'Zeilen';
        const ls = m.lines.map((x) => x + 1).join(', '), cs = m.cover.map((x) => x + 1).join(', ');
        return { title: t, nudge: `Die ${m.d} ist in ${m.n} ${L} auf dieselben ${m.n} ${C} beschränkt.`,
          detail: `In den ${L} ${ls} kann die ${m.d} nur in den ${C} ${cs} stehen. Jede dieser ${L} braucht eine ${m.d}, also belegen sie die ${m.d} der ${C} ${cs}. Streiche die ${m.d} im Rest dieser ${C}. ${elims(s)}` };
      }
      case 'xyWing':
        return { title: t, nudge: 'Drei Felder mit je zwei Kandidaten bilden einen Flügel.',
          detail: `Drehpunkt ${cell(m.p)} (${m.x}·${m.y}), Flügel ${cell(m.a)} (${m.x}·${m.z}) und ${cell(m.b)} (${m.y}·${m.z}). Ist der Drehpunkt ${m.x}, gilt ${cell(m.a)} = ${m.z}; ist er ${m.y}, gilt ${cell(m.b)} = ${m.z}. In jedem Fall ist ein Flügel ${m.z}, also streiche die ${m.z} aus Feldern, die beide Flügel sehen. ${elims(s)}` };
    }
  },
};
