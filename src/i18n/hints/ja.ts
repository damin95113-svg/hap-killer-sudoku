import { rowOf, colOf } from '../../engine/core';
import type { RegionRef, Step, EqInfo } from '../../engine/logic';
import { comboList, dl, groupElims, type HintLang } from './common';

const cell = (i: number) => `R${rowOf(i) + 1}C${colOf(i) + 1}`;
const cells = (cs: number[]) => cs.map(cell).join('、');
const house = (h: number) => (h < 9 ? `${h + 1}行目` : h < 18 ? `${h - 8}列目` : `ブロック${h - 17}`);
const range = (ids: number[]) => (ids.length === 1 ? `${ids[0] + 1}` : `${ids[0] + 1}〜${ids[ids.length - 1] + 1}`);
const region = (r: RegionRef) =>
  r.kind === 'box' ? `ブロック${r.ids[0] + 1}` : r.kind === 'rows' ? `${range(r.ids)}行目` : r.kind === 'cols' ? `${range(r.ids)}列目` : `ブロック${r.ids.map((b) => b + 1).join('・')}`;
const combos = (ms: number[]) => comboList(ms, (n) => `ほか${n}通り`);
const digits = (d: number[] | number) => dl(d, '・');
const cage = (sum: number) => `合計${sum}のケージ`;
const elims = (s: Step) => {
  const g = groupElims(s.elims).map(([c, ds]) => `${cell(c)}（${dl(ds)}）`);
  return g.length > 5 ? `消せる候補：${g.slice(0, 5).join('、')} ほか${g.length - 5}マス。` : `消せる候補：${g.join('、')}。`;
};
function eqText(r: RegionRef, e: EqInfo) {
  const p: string[] = [];
  p.push(`${region(r)}の合計は${e.total}${e.houses > 1 ? `（45×${e.houses}）` : ''}です。`);
  p.push(e.insideCount ? `中に丸ごと入るケージの合計は${e.insideSum}。` : '中に丸ごと入るケージはありません。');
  if (e.outCount) p.push(`はみ出したケージを丸ごと足すと（${e.outSum}）、外に出たマス（アウティー）の分だけ超えます。`);
  if (e.hasInnies) p.push('残りは領域内にはみ出してきたマス（イニー）です。');
  if (e.placed.length) p.push(`置いた数字 ${e.placed.join('・')} も考慮します。`);
  return p.join('');
}

export const ja: HintLang = {
  cell,
  tech: {
    nakedSingle: 'ネイキッドシングル', hiddenSingle: 'ヒドゥンシングル', cageLastCell: 'ケージ最後のマス', rule45: '45の法則',
    cageCombo: 'ケージの組み合わせ', uniqueCombo: '唯一の組み合わせ', cageInHouse: 'ケージの独占',
    rule45multi: '45の法則（複数領域）', cageComboFull: '組み合わせの配置', lockedCandidates: 'ポインティング・クレーミング',
    cagePointing: 'ケージの必須数字', nakedPair: 'ネイキッドペア', hiddenPair: 'ヒドゥンペア', nakedTriple: 'ネイキッドトリプル',
    hiddenTriple: 'ヒドゥントリプル', rule45sum: '45の法則：和と差', cageConflict: 'ケージの衝突',
    xWing: 'X-ウィング', swordfish: 'ソードフィッシュ', xyWing: 'XY-ウィング',
  },
  render(s) {
    const m = s.m;
    const t = ja.tech[s.tech];
    switch (m.k) {
      case 'nakedSingle':
        return { title: t, nudge: '候補が1つだけ残ったマスがあります。', detail: `${cell(m.cell)}は${m.d}しか入りません。ほかの数字は行・列・ブロック・ケージで使われているか、すでに消えています。` };
      case 'hiddenSingle':
        return { title: t, nudge: `${house(m.house)}で${m.d}が入る場所を探しましょう。`, detail: `${house(m.house)}にはすべての数字が1回ずつ必要で、${m.d}が入るのは${cell(m.cell)}だけ。よって${cell(m.cell)} = ${m.d}。` };
      case 'cageLastCell':
        return { title: t, nudge: '空きが1マスだけのケージがあります。', detail: m.others.length
          ? `${cage(m.sum)}にはすでに${m.others.join('・')}が入っています。最後のマスは ${m.sum} − ${m.others.join(' − ')} = ${m.d}。`
          : `この1マスのケージは合計${m.sum}なので、${cell(m.cell)} = ${m.d}。` };
      case 'cageCombo':
        return {
          title: m.unique ? ja.tech.uniqueCombo : t,
          nudge: m.unique ? '作り方が1通りしかないケージがあります。' : 'ケージに合う組み合わせを考えましょう。',
          detail: `${m.partial ? `${cage(m.sum)}の残り${m.n}マスの合計は${m.rem}です。` : `${m.n}マスで合計${m.sum}のケージです。`}異なる数字での組み合わせは${combos(m.combos)}だけなので、これらのマスには${digits(m.union)}しか入りません。${elims(s)}`,
        };
      case 'cageInHouse':
        return { title: t, nudge: `${house(m.house)}の中のケージが必ず使う数字を確かめましょう。`,
          detail: `${cage(m.sum)}のどの組み合わせ（${combos(m.combos)}）にも${digits(m.req)}が含まれます。空きマスはすべて${house(m.house)}にあるので、そこのほかのマスには${digits(m.req)}が入りません。${elims(s)}` };
      case 'rule45':
        return { title: t, nudge: `${region(m.region)}に45の法則を使うと、${m.outie ? 'アウティー（はみ出したマス）' : 'イニー（内側のマス）'}が1つ決まります。`,
          detail: `${eqText(m.region, m.eq)}よって${cell(m.cell)} = ${m.calc} = ${m.d}。` };
      case 'rule45sum': {
        const lhs = m.terms.map((x, k) => `${k ? (x.coef > 0 ? ' + ' : ' − ') : ''}${cell(x.cell)}`).join('');
        return { title: t, nudge: `${region(m.region)}の45の法則から、${m.terms.length}マスの${m.allPlus ? '和' : '差'}の条件が得られます。`,
          detail: `${eqText(m.region, m.eq)}式：${lhs} = ${m.c}。候補をこの式に当てはめると（同じ行・列・ブロック・ケージのマスは別の数字）、いくつかが除外されます。${elims(s)}` };
      }
      case 'cageComboFull':
        return { title: t, nudge: 'ケージの組み合わせを各マスの候補と突き合わせましょう。',
          detail: `今の候補では、${cage(m.sum)}の空き${m.n}マスを埋められるのは${combos(m.combos)}だけです。すべての置き方を試すと、一度も使われない候補があります。${elims(s)}` };
      case 'lockedCandidates':
        return { title: t, nudge: `${house(m.house)}で${m.d}が入る場所を見ましょう。`,
          detail: `${house(m.house)}の${m.d}は${cells(m.cells)}のどれかに入ります。これらはすべて${house(m.house2)}にもあるので、${house(m.house2)}のほかの場所に${m.d}は入りません。${elims(s)}` };
      case 'cagePointing':
        return { title: t, nudge: `${cage(m.sum)}が必ず含む数字があります。`,
          detail: `${cage(m.sum)}のどの組み合わせ（${combos(m.combos)}）にも${m.d}が含まれます。ケージ内で${m.d}が入れるのは${cells(m.cells)}だけで、すべて${house(m.house)}にあります。よって${house(m.house)}の残りから${m.d}を消せます。${elims(s)}` };
      case 'nakedSubset': {
        const u = 'house' in m.unit ? house(m.unit.house) : cage(m.unit.cageSum);
        return { title: t, nudge: `${u}で同じ${m.n}つの候補を持つ${m.n}マスを探しましょう。`,
          detail: `${cells(m.cells)}の候補は${digits(m.digits)}だけ。${m.n}マスに${m.n}数字なので、これらで分け合います。${u}のほかのマスから${digits(m.digits)}を消します。${elims(s)}` };
      }
      case 'hiddenSubset':
        return { title: t, nudge: `${house(m.house)}で${digits(m.digits)}が入る場所を見ましょう。`,
          detail: `${house(m.house)}で${digits(m.digits)}が入るのは${cells(m.cells)}だけ。${m.n}数字がこの${m.n}マスを埋めるので、ほかの候補は消せます。${elims(s)}` };
      case 'cageConflict':
        return { title: t, nudge: `${house(m.house)}を共有する2つのケージを比べましょう。`,
          detail: `${cage(m.sumA)}と${cage(m.sumB)}はどちらも${house(m.house)}にあるので、数字を共有できません。${cage(m.sumB)}の組み合わせ（${combos(m.combosB)}）と両立できるのは、${cage(m.sumA)}の${combos(m.combosA)}だけです。${elims(s)}` };
      case 'fish': {
        const L = m.byRow ? '行' : '列', C = m.byRow ? '列' : '行';
        const ls = m.lines.map((x) => x + 1).join('・'), cs = m.cover.map((x) => x + 1).join('・');
        return { title: t, nudge: `${m.n}つの${L}で、${m.d}が同じ${m.n}つの${C}に限られています。`,
          detail: `${ls}${L}目では、${m.d}は${cs}${C}目にしか入りません。どの${L}にも${m.d}が1つ必要なので、${cs}${C}目の${m.d}はこれらで使い切ります。その${C}のほかのマスから${m.d}を消します。${elims(s)}` };
      }
      case 'xyWing':
        return { title: t, nudge: '候補2つのマス3つが翼の形を作っています。',
          detail: `軸 ${cell(m.p)}（${m.x}・${m.y}）、翼 ${cell(m.a)}（${m.x}・${m.z}）と ${cell(m.b)}（${m.y}・${m.z}）。軸が${m.x}なら${cell(m.a)} = ${m.z}、${m.y}なら${cell(m.b)} = ${m.z}。どちらにしても片方の翼は${m.z}なので、両方の翼が見えるマスから${m.z}を消します。${elims(s)}` };
    }
  },
};
