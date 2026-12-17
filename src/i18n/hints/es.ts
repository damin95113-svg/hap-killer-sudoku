import { rowOf, colOf } from '../../engine/core';
import type { RegionRef, Step, EqInfo } from '../../engine/logic';
import { comboList, dl, groupElims, type HintLang } from './common';

const cell = (i: number) => `F${rowOf(i) + 1}C${colOf(i) + 1}`;
const cells = (cs: number[]) => cs.map(cell).join(', ');
const house = (h: number) => (h < 9 ? `la fila ${h + 1}` : h < 18 ? `la columna ${h - 8}` : `la caja ${h - 17}`);
const range = (ids: number[]) => (ids.length === 1 ? `${ids[0] + 1}` : `${ids[0] + 1} a ${ids[ids.length - 1] + 1}`);
const region = (r: RegionRef) =>
  r.kind === 'box' ? `la caja ${r.ids[0] + 1}` : r.kind === 'rows' ? (r.ids.length > 1 ? `las filas ${range(r.ids)}` : `la fila ${range(r.ids)}`)
    : r.kind === 'cols' ? (r.ids.length > 1 ? `las columnas ${range(r.ids)}` : `la columna ${range(r.ids)}`) : `las cajas ${r.ids.map((b) => b + 1).join(', ')}`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const combos = (ms: number[]) => comboList(ms, (n) => `y ${n} más`);
const digits = (d: number[] | number) => dl(d, ', ');
const cage = (sum: number) => `la jaula de ${sum}`;
const elims = (s: Step) => {
  const g = groupElims(s.elims).map(([c, ds]) => `${cell(c)} (${dl(ds)})`);
  return g.length > 5 ? `Quitar: ${g.slice(0, 5).join(', ')} y ${g.length - 5} casillas más.` : `Quitar: ${g.join(', ')}.`;
};
function eqText(r: RegionRef, e: EqInfo) {
  const p: string[] = [];
  const plural = r.ids.length > 1 || r.kind === 'boxes';
  p.push(`${cap(region(r))} ${plural ? 'suman' : 'suma'} ${e.total}${e.houses > 1 ? ` (45×${e.houses})` : ''}.`);
  p.push(e.insideCount ? `Las jaulas que quedan dentro suman ${e.insideSum}.` : 'Ninguna jaula queda entera dentro.');
  if (e.outCount) p.push(`Si sumas ${e.outCount > 1 ? 'las jaulas que cruzan el borde' : 'la jaula que cruza el borde'} entera${e.outCount > 1 ? 's' : ''} (${e.outSum}), te pasas en lo que suman las casillas que sobresalen (de fuera).`);
  if (e.hasInnies) p.push('Las casillas que entran en la región (de dentro) completan el resto.');
  if (e.placed.length) p.push(`Se tienen en cuenta los números colocados ${e.placed.join(', ')}.`);
  return p.join(' ');
}

export const es: HintLang = {
  cell,
  tech: {
    nakedSingle: 'Único desnudo', hiddenSingle: 'Único oculto', cageLastCell: 'Última casilla de la jaula', rule45: 'Regla del 45',
    cageCombo: 'Combinaciones de la jaula', uniqueCombo: 'Combinación única', cageInHouse: 'La jaula se queda sus números',
    rule45multi: 'Regla del 45 (varias unidades)', cageComboFull: 'Colocación de combinaciones', lockedCandidates: 'Apuntado y reclamación',
    cagePointing: 'Número obligatorio de la jaula', nakedPair: 'Pareja desnuda', hiddenPair: 'Pareja oculta', nakedTriple: 'Trío desnudo',
    hiddenTriple: 'Trío oculto', rule45sum: 'Regla del 45: suma / diferencia', cageConflict: 'Choque de jaulas',
    xWing: 'X-Wing', swordfish: 'Swordfish', xyWing: 'XY-Wing',
  },
  render(s) {
    const m = s.m;
    const t = es.tech[s.tech];
    switch (m.k) {
      case 'nakedSingle':
        return { title: t, nudge: 'Una casilla tiene un solo candidato.', detail: `${cell(m.cell)} solo puede ser ${m.d}: los demás números ya están en su fila, columna, caja o jaula, o se han eliminado.` };
      case 'hiddenSingle':
        return { title: t, nudge: `Mira dónde puede ir el ${m.d} en ${house(m.house)}.`, detail: `${cap(house(m.house))} necesita cada número una vez, y el ${m.d} solo cabe en ${cell(m.cell)}. Así que ${cell(m.cell)} = ${m.d}.` };
      case 'cageLastCell':
        return { title: t, nudge: 'A una jaula le queda una sola casilla vacía.', detail: m.others.length
          ? `${cap(cage(m.sum))} ya tiene ${m.others.join(', ')}. La última casilla es ${m.sum} − ${m.others.join(' − ')} = ${m.d}.`
          : `Esta jaula de una casilla suma ${m.sum}, así que ${cell(m.cell)} = ${m.d}.` };
      case 'cageCombo':
        return {
          title: m.unique ? es.tech.uniqueCombo : t,
          nudge: m.unique ? 'Una jaula solo puede formarse de una manera.' : 'Averigua qué combinaciones encajan en una jaula.',
          detail: `${m.partial ? `Las ${m.n} casillas que quedan de ${cage(m.sum)} suman ${m.rem}.` : `Es una jaula de ${m.n} casillas que suma ${m.sum}.`} Con números distintos, ${m.combos.length > 1 ? 'las únicas combinaciones son' : 'la única combinación es'} ${combos(m.combos)}, así que estas casillas solo pueden tener ${digits(m.union)}. ${elims(s)}`,
        };
      case 'cageInHouse':
        return { title: t, nudge: `Comprueba qué números debe usar la jaula de ${house(m.house)}.`,
          detail: `Todas las combinaciones de ${cage(m.sum)} (${combos(m.combos)}) contienen ${digits(m.req)}. Todas sus casillas vacías están en ${house(m.house)}, así que ninguna otra casilla de ahí puede tener ${digits(m.req)}. ${elims(s)}` };
      case 'rule45':
        return { title: t, nudge: `Aplica la regla del 45 a ${region(m.region)}: una casilla ${m.outie ? 'de fuera (que sobresale)' : 'de dentro (que entra)'} queda fijada.`,
          detail: `${eqText(m.region, m.eq)} Así que ${cell(m.cell)} = ${m.calc} = ${m.d}.` };
      case 'rule45sum': {
        const lhs = m.terms.map((x, k) => `${k ? (x.coef > 0 ? ' + ' : ' − ') : ''}${cell(x.cell)}`).join('');
        return { title: t, nudge: `La regla del 45 en ${region(m.region)} da una condición de ${m.allPlus ? 'suma' : 'diferencia'} sobre ${m.terms.length} casillas.`,
          detail: `${eqText(m.region, m.eq)} Ecuación: ${lhs} = ${m.c}. Al ajustar los candidatos (las casillas de la misma fila, columna, caja o jaula son distintas), algunos quedan descartados. ${elims(s)}` };
      }
      case 'cageComboFull':
        return { title: t, nudge: 'Cruza las combinaciones de una jaula con los candidatos de cada casilla.',
          detail: `Con los candidatos actuales, las ${m.n} casillas vacías de ${cage(m.sum)} solo pueden llenarse con ${combos(m.combos)}. Probando cada colocación, algunos candidatos nunca se usan. ${elims(s)}` };
      case 'lockedCandidates':
        return { title: t, nudge: `Mira dónde puede ir el ${m.d} en ${house(m.house)}.`,
          detail: `En ${house(m.house)}, el ${m.d} debe ir en ${cells(m.cells)}. Todas están también en ${house(m.house2)}, así que el ${m.d} no puede estar en otro sitio de ${house(m.house2)}. ${elims(s)}` };
      case 'cagePointing':
        return { title: t, nudge: `${cap(cage(m.sum))} debe contener cierto número.`,
          detail: `Todas las combinaciones de ${cage(m.sum)} (${combos(m.combos)}) contienen el ${m.d}. Dentro de la jaula, el ${m.d} solo puede ir en ${cells(m.cells)}, todas en ${house(m.house)}. Así que el ${m.d} queda descartado en el resto de ${house(m.house)}. ${elims(s)}` };
      case 'nakedSubset': {
        const u = 'house' in m.unit ? house(m.unit.house) : cage(m.unit.cageSum);
        return { title: t, nudge: `Encuentra ${m.n} casillas de ${u} con los mismos ${m.n} candidatos.`,
          detail: `${cells(m.cells)} solo tienen los candidatos ${digits(m.digits)}. ${m.n} casillas, ${m.n} números: se los reparten, así que quita ${digits(m.digits)} del resto de casillas de ${u}. ${elims(s)}` };
      }
      case 'hiddenSubset':
        return { title: t, nudge: `Mira dónde pueden ir ${digits(m.digits)} en ${house(m.house)}.`,
          detail: `En ${house(m.house)}, los números ${digits(m.digits)} solo caben en ${cells(m.cells)}. ${m.n} números llenan esas ${m.n} casillas, así que sus otros candidatos sobran. ${elims(s)}` };
      case 'cageConflict':
        return { title: t, nudge: `Compara dos jaulas que comparten ${house(m.house)}.`,
          detail: `${cap(cage(m.sumA))} y ${cage(m.sumB)} están en ${house(m.house)}, así que no pueden compartir números. Solo ${combos(m.combosA)} de ${cage(m.sumA)} son compatibles con alguna combinación de ${cage(m.sumB)} (${combos(m.combosB)}). ${elims(s)}` };
      case 'fish': {
        const L = m.byRow ? 'filas' : 'columnas', C = m.byRow ? 'columnas' : 'filas';
        const ls = m.lines.map((x) => x + 1).join(', '), cs = m.cover.map((x) => x + 1).join(', ');
        return { title: t, nudge: `El ${m.d} está limitado a las mismas ${m.n} ${C} en ${m.n} ${L}.`,
          detail: `En las ${L} ${ls}, el ${m.d} solo puede estar en las ${C} ${cs}. Cada una de esas ${L} necesita un ${m.d}, así que ocupan los ${m.d} de las ${C} ${cs}. Quita el ${m.d} del resto de esas ${C}. ${elims(s)}` };
      }
      case 'xyWing':
        return { title: t, nudge: 'Tres casillas con dos candidatos forman un ala.',
          detail: `Pivote ${cell(m.p)} (${m.x}·${m.y}), alas ${cell(m.a)} (${m.x}·${m.z}) y ${cell(m.b)} (${m.y}·${m.z}). Si el pivote es ${m.x}, ${cell(m.a)} = ${m.z}; si es ${m.y}, ${cell(m.b)} = ${m.z}. En ambos casos un ala es ${m.z}, así que quita el ${m.z} de las casillas que ven ambas alas. ${elims(s)}` };
    }
  },
};
