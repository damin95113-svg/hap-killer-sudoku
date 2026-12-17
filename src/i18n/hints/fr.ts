import { rowOf, colOf } from '../../engine/core';
import type { RegionRef, Step, EqInfo } from '../../engine/logic';
import { comboList, dl, groupElims, type HintLang } from './common';

const cell = (i: number) => `L${rowOf(i) + 1}C${colOf(i) + 1}`;
const cells = (cs: number[]) => cs.map(cell).join(', ');
const house = (h: number) => (h < 9 ? `la ligne ${h + 1}` : h < 18 ? `la colonne ${h - 8}` : `la région ${h - 17}`);
const range = (ids: number[]) => (ids.length === 1 ? `${ids[0] + 1}` : `${ids[0] + 1} à ${ids[ids.length - 1] + 1}`);
const region = (r: RegionRef) =>
  r.kind === 'box' ? `la région ${r.ids[0] + 1}` : r.kind === 'rows' ? (r.ids.length > 1 ? `les lignes ${range(r.ids)}` : `la ligne ${range(r.ids)}`)
    : r.kind === 'cols' ? (r.ids.length > 1 ? `les colonnes ${range(r.ids)}` : `la colonne ${range(r.ids)}`) : `les régions ${r.ids.map((b) => b + 1).join(', ')}`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const combos = (ms: number[]) => comboList(ms, (n) => `et ${n} autres`);
const digits = (d: number[] | number) => dl(d, ', ');
const cage = (sum: number) => `la cage de ${sum}`;
const elims = (s: Step) => {
  const g = groupElims(s.elims).map(([c, ds]) => `${cell(c)} (${dl(ds)})`);
  return g.length > 5 ? `À retirer : ${g.slice(0, 5).join(', ')} et ${g.length - 5} autres cases.` : `À retirer : ${g.join(', ')}.`;
};
function eqText(r: RegionRef, e: EqInfo) {
  const p: string[] = [];
  const plural = r.ids.length > 1 || r.kind === 'boxes';
  p.push(`${cap(region(r))} ${plural ? 'font' : 'fait'} ${e.total}${e.houses > 1 ? ` (45×${e.houses})` : ''}.`);
  p.push(e.insideCount ? `Les cages entièrement à l’intérieur font ${e.insideSum}.` : 'Aucune cage n’est entièrement à l’intérieur.');
  if (e.outCount) p.push(`En ajoutant ${e.outCount > 1 ? 'les cages débordantes entières' : 'la cage débordante entière'} (${e.outSum}), on dépasse de la valeur des cases qui sortent (externes).`);
  if (e.hasInnies) p.push('Les cases débordantes à l’intérieur (internes) font le reste.');
  if (e.placed.length) p.push(`Les chiffres placés ${e.placed.join(', ')} sont pris en compte.`);
  return p.join(' ');
}

export const fr: HintLang = {
  cell,
  tech: {
    nakedSingle: 'Singleton nu', hiddenSingle: 'Singleton caché', cageLastCell: 'Dernière case de la cage', rule45: 'Règle du 45',
    cageCombo: 'Combinaisons de la cage', uniqueCombo: 'Combinaison unique', cageInHouse: 'La cage possède ses chiffres',
    rule45multi: 'Règle du 45 (plusieurs unités)', cageComboFull: 'Placement des combinaisons', lockedCandidates: 'Pointage et réclamation',
    cagePointing: 'Chiffre obligatoire de la cage', nakedPair: 'Paire nue', hiddenPair: 'Paire cachée', nakedTriple: 'Triplet nu',
    hiddenTriple: 'Triplet caché', rule45sum: 'Règle du 45 : somme / différence', cageConflict: 'Conflit de cages',
    xWing: 'X-Wing', swordfish: 'Swordfish', xyWing: 'XY-Wing',
  },
  render(s) {
    const m = s.m;
    const t = fr.tech[s.tech];
    switch (m.k) {
      case 'nakedSingle':
        return { title: t, nudge: 'Une case n’a plus qu’un seul candidat.', detail: `${cell(m.cell)} ne peut être que ${m.d} : tous les autres chiffres sont déjà dans sa ligne, sa colonne, sa région ou sa cage, ou ont été éliminés.` };
      case 'hiddenSingle':
        return { title: t, nudge: `Regardez où le ${m.d} peut aller dans ${house(m.house)}.`, detail: `${cap(house(m.house))} doit contenir chaque chiffre une fois, et le ${m.d} ne tient qu’en ${cell(m.cell)}. Donc ${cell(m.cell)} = ${m.d}.` };
      case 'cageLastCell':
        return { title: t, nudge: 'Une cage n’a plus qu’une case vide.', detail: m.others.length
          ? `${cap(cage(m.sum))} contient déjà ${m.others.join(', ')}. La dernière case vaut ${m.sum} − ${m.others.join(' − ')} = ${m.d}.`
          : `Cette cage d’une case vaut ${m.sum}, donc ${cell(m.cell)} = ${m.d}.` };
      case 'cageCombo':
        return {
          title: m.unique ? fr.tech.uniqueCombo : t,
          nudge: m.unique ? 'Une cage ne peut se former que d’une seule façon.' : 'Cherchez quelles combinaisons conviennent à une cage.',
          detail: `${m.partial ? `Les ${m.n} cases restantes de ${cage(m.sum)} font ${m.rem}.` : `C’est une cage de ${m.n} cases qui vaut ${m.sum}.`} Avec des chiffres distincts, ${m.combos.length > 1 ? 'les seules combinaisons sont' : 'la seule combinaison est'} ${combos(m.combos)} : ces cases ne peuvent contenir que ${digits(m.union)}. ${elims(s)}`,
        };
      case 'cageInHouse':
        return { title: t, nudge: `Vérifiez les chiffres que la cage dans ${house(m.house)} doit utiliser.`,
          detail: `Chaque combinaison de ${cage(m.sum)} (${combos(m.combos)}) contient ${digits(m.req)}. Toutes ses cases vides sont dans ${house(m.house)} : aucune autre case de cette unité ne peut contenir ${digits(m.req)}. ${elims(s)}` };
      case 'rule45':
        return { title: t, nudge: `Appliquez la règle du 45 à ${region(m.region)} : une case ${m.outie ? 'externe (qui dépasse)' : 'interne (qui rentre)'} est fixée.`,
          detail: `${eqText(m.region, m.eq)} Donc ${cell(m.cell)} = ${m.calc} = ${m.d}.` };
      case 'rule45sum': {
        const lhs = m.terms.map((x, k) => `${k ? (x.coef > 0 ? ' + ' : ' − ') : ''}${cell(x.cell)}`).join('');
        return { title: t, nudge: `La règle du 45 sur ${region(m.region)} donne une condition de ${m.allPlus ? 'somme' : 'différence'} sur ${m.terms.length} cases.`,
          detail: `${eqText(m.region, m.eq)} Équation : ${lhs} = ${m.c}. En y confrontant les candidats (les cases d’une même ligne, colonne, région ou cage diffèrent), certains tombent. ${elims(s)}` };
      }
      case 'cageComboFull':
        return { title: t, nudge: 'Confrontez les combinaisons d’une cage aux candidats de chaque case.',
          detail: `Avec les candidats actuels, les ${m.n} cases vides de ${cage(m.sum)} ne peuvent être remplies que par ${combos(m.combos)}. En essayant chaque placement, certains candidats ne servent jamais. ${elims(s)}` };
      case 'lockedCandidates':
        return { title: t, nudge: `Regardez où le ${m.d} peut aller dans ${house(m.house)}.`,
          detail: `Dans ${house(m.house)}, le ${m.d} doit aller en ${cells(m.cells)}. Ces cases sont toutes aussi dans ${house(m.house2)} : le ${m.d} ne peut donc pas être ailleurs dans ${house(m.house2)}. ${elims(s)}` };
      case 'cagePointing':
        return { title: t, nudge: `${cap(cage(m.sum))} doit contenir un certain chiffre.`,
          detail: `Chaque combinaison de ${cage(m.sum)} (${combos(m.combos)}) contient le ${m.d}. Dans la cage, le ${m.d} ne peut aller qu’en ${cells(m.cells)}, toutes dans ${house(m.house)}. Le ${m.d} est donc exclu du reste de ${house(m.house)}. ${elims(s)}` };
      case 'nakedSubset': {
        const u = 'house' in m.unit ? house(m.unit.house) : cage(m.unit.cageSum);
        return { title: t, nudge: `Trouvez ${m.n} cases de ${u} qui partagent les mêmes ${m.n} candidats.`,
          detail: `${cells(m.cells)} n’ont que les candidats ${digits(m.digits)}. ${m.n} cases, ${m.n} chiffres : elles se les partagent, donc retirez ${digits(m.digits)} des autres cases de ${u}. ${elims(s)}` };
      }
      case 'hiddenSubset':
        return { title: t, nudge: `Regardez où ${digits(m.digits)} peuvent aller dans ${house(m.house)}.`,
          detail: `Dans ${house(m.house)}, les chiffres ${digits(m.digits)} ne tiennent qu’en ${cells(m.cells)}. ${m.n} chiffres remplissent ces ${m.n} cases : leurs autres candidats disparaissent. ${elims(s)}` };
      case 'cageConflict':
        return { title: t, nudge: `Comparez deux cages qui partagent ${house(m.house)}.`,
          detail: `${cap(cage(m.sumA))} et ${cage(m.sumB)} sont toutes deux dans ${house(m.house)} : elles ne peuvent pas partager de chiffre. Seules ${combos(m.combosA)} de ${cage(m.sumA)} sont compatibles avec une combinaison de ${cage(m.sumB)} (${combos(m.combosB)}). ${elims(s)}` };
      case 'fish': {
        const L = m.byRow ? 'lignes' : 'colonnes', C = m.byRow ? 'colonnes' : 'lignes';
        const ls = m.lines.map((x) => x + 1).join(', '), cs = m.cover.map((x) => x + 1).join(', ');
        return { title: t, nudge: `Le ${m.d} est limité aux ${m.n} mêmes ${C} dans ${m.n} ${L}.`,
          detail: `Dans les ${L} ${ls}, le ${m.d} ne peut être que dans les ${C} ${cs}. Chacune de ces ${L} a besoin d’un ${m.d} : elles prennent les ${m.d} des ${C} ${cs}. Retirez le ${m.d} du reste de ces ${C}. ${elims(s)}` };
      }
      case 'xyWing':
        return { title: t, nudge: 'Trois cases à deux candidats forment une aile.',
          detail: `Pivot ${cell(m.p)} (${m.x}·${m.y}), ailes ${cell(m.a)} (${m.x}·${m.z}) et ${cell(m.b)} (${m.y}·${m.z}). Si le pivot vaut ${m.x}, ${cell(m.a)} = ${m.z} ; s’il vaut ${m.y}, ${cell(m.b)} = ${m.z}. Dans tous les cas une aile vaut ${m.z} : retirez le ${m.z} des cases qui voient les deux ailes. ${elims(s)}` };
    }
  },
};
