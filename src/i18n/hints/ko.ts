import { rowOf, colOf } from '../../engine/core';
import type { RegionRef, Step, EqInfo } from '../../engine/logic';
import { josa } from '../josa';
import { comboList, dl, groupElims, type HintLang } from './common';

const cell = (i: number) => `${rowOf(i) + 1}행 ${colOf(i) + 1}열`;
const cells = (cs: number[]) => cs.map(cell).join(', ');
const house = (h: number) => (h < 9 ? `${h + 1}행` : h < 18 ? `${h - 8}열` : `${h - 17}번 박스`);
const range = (ids: number[]) => (ids.length === 1 ? `${ids[0] + 1}` : `${ids[0] + 1}~${ids[ids.length - 1] + 1}`);
const region = (r: RegionRef) =>
  r.kind === 'box' ? `${r.ids[0] + 1}번 박스` : r.kind === 'rows' ? `${range(r.ids)}행` : r.kind === 'cols' ? `${range(r.ids)}열` : `${r.ids.map((b) => b + 1).join('·')}번 박스`;
const combos = (ms: number[]) => comboList(ms, (n) => `외 ${n}가지`);
const digits = (d: number[] | number) => dl(d);
const elims = (s: Step) => {
  const g = groupElims(s.elims).map(([c, ds]) => `${cell(c)}(${dl(ds)})`);
  return g.length > 5 ? `지울 후보: ${g.slice(0, 5).join(', ')} 외 ${g.length - 5}칸.` : `지울 후보: ${g.join(', ')}.`;
};
function eqText(r: RegionRef, e: EqInfo) {
  const p: string[] = [];
  const suffix = e.houses > 1 ? `(45×${e.houses})` : '';
  p.push(`${josa(region(r), '은/는')} 합이 ${josa(e.total, '이에요/예요').replace(String(e.total), String(e.total) + suffix)}.`);
  p.push(e.insideCount ? `이 안에 완전히 들어간 케이지들의 합은 ${josa(e.insideSum, '이에요/예요')}.` : '이 안에 완전히 들어간 케이지는 없어요.');
  if (e.outCount) p.push(`걸쳐 있는 케이지${e.outCount > 1 ? '들' : ''}(합 ${e.outSum})까지 통째로 더하면, 영역 밖으로 삐져나온 칸(아웃니)만큼 넘쳐요.`);
  if (e.hasInnies) p.push('안쪽으로 걸친 칸(이니)이 나머지를 채워요.');
  if (e.placed.length) p.push(`이미 놓인 숫자 ${e.placed.join(', ')}도 반영해요.`);
  return p.join(' ');
}

export const ko: HintLang = {
  cell,
  tech: {
    nakedSingle: '유일 후보', hiddenSingle: '유일 자리', cageLastCell: '케이지 마지막 칸', rule45: '45의 법칙',
    cageCombo: '케이지 조합', uniqueCombo: '유일 조합', cageInHouse: '케이지 독점', rule45multi: '45의 법칙 (여러 영역)',
    cageComboFull: '조합 배치 검사', lockedCandidates: '줄·박스 교차', cagePointing: '케이지 필수 숫자',
    nakedPair: '네이키드 페어', hiddenPair: '히든 페어', nakedTriple: '네이키드 트리플', hiddenTriple: '히든 트리플',
    rule45sum: '45의 법칙 · 합/차 제약', cageConflict: '케이지 조합 충돌', xWing: 'X-윙', swordfish: '소드피시', xyWing: 'XY-윙',
  },
  render(s) {
    const m = s.m;
    const t = ko.tech[s.tech];
    switch (m.k) {
      case 'nakedSingle':
        return { title: t, nudge: '후보가 하나만 남은 칸이 있어요.', detail: `${cell(m.cell)}에는 ${m.d}만 들어갈 수 있어요. 같은 행·열·박스·케이지에 놓인 숫자와 이미 지운 후보를 빼면 ${josa(m.d, '이/가')} 유일하게 남아요.` };
      case 'hiddenSingle':
        return { title: t, nudge: `${house(m.house)}에서 숫자 ${josa(m.d, '이/가')} 갈 수 있는 곳을 찾아보세요.`,
          detail: `${house(m.house)}에는 1부터 9까지 한 번씩 들어가야 해요. 숫자 ${josa(m.d, '이/가')} 들어갈 수 있는 칸은 ${cell(m.cell)}뿐이에요. 따라서 ${cell(m.cell)} = ${m.d}.` };
      case 'cageLastCell':
        return { title: t, nudge: '빈칸이 하나만 남은 케이지가 있어요.', detail: m.others.length
          ? `합 ${m.sum} 케이지에 이미 ${josa(m.others.join(', '), '이/가')} 놓여 있어요. 남은 칸은 ${m.sum} − ${m.others.join(' − ')} = ${m.d}.`
          : `한 칸짜리 케이지의 합이 ${josa(m.sum, '이에요/예요')}. 그러니 ${cell(m.cell)} = ${m.d}.` };
      case 'cageCombo':
        return {
          title: m.unique ? ko.tech.uniqueCombo : t,
          nudge: m.unique ? '숫자 조합이 하나뿐인 케이지가 있어요.' : '가능한 숫자 조합을 따져볼 케이지가 있어요.',
          detail: `${m.partial ? `합 ${m.sum} 케이지의 남은 ${m.n}칸은 합이 ${josa(m.rem, '이에요/예요')}.` : `${m.n}칸의 합이 ${m.sum}인 케이지예요.`} 서로 다른 숫자로 만들 수 있는 조합은 ${combos(m.combos)}뿐이에요. 그러니 이 칸들에는 ${digits(m.union)} 외의 숫자가 들어갈 수 없어요. ${elims(s)}`,
        };
      case 'cageInHouse':
        return { title: t, nudge: `${house(m.house)} 안에 들어 있는 케이지가 어떤 숫자를 꼭 써야 하는지 보세요.`,
          detail: `이 케이지(합 ${m.sum})의 가능한 조합 ${combos(m.combos)}에는 ${josa(digits(m.req), '이/가')} 항상 들어 있어요. 케이지의 빈칸이 모두 ${house(m.house)} 안에 있으니, ${house(m.house)}의 다른 칸에는 ${josa(digits(m.req), '이/가')} 올 수 없어요. ${elims(s)}` };
      case 'rule45':
        return { title: t, nudge: `${josa(region(m.region), '을/를')} 45의 법칙으로 계산해 보세요. ${m.outie ? '아웃니(밖으로 삐져나온 칸)' : '이니(안쪽에 걸친 칸)'} 하나가 정해져요.`,
          detail: `${eqText(m.region, m.eq)} 계산: ${cell(m.cell)} = ${m.calc} = ${m.d}.` };
      case 'rule45sum': {
        const lhs = m.terms.map((x, k) => `${k ? (x.coef > 0 ? ' + ' : ' − ') : ''}${cell(x.cell)}`).join('');
        return { title: t, nudge: `${josa(region(m.region), '을/를')} 45의 법칙으로 계산하면 ${m.terms.length}칸에 대한 ${m.allPlus ? '합' : '차'} 조건이 생겨요.`,
          detail: `${eqText(m.region, m.eq)} 식: ${lhs} = ${m.c}. 이 식을 만족하도록 각 칸의 후보를 맞춰 보면(같은 줄·박스·케이지 칸은 서로 다른 숫자), 쓸 수 없는 후보가 있어요. ${elims(s)}` };
      }
      case 'cageComboFull':
        return { title: t, nudge: '케이지 하나의 조합을 각 칸의 후보와 맞춰 보세요.',
          detail: `합 ${m.sum} 케이지의 빈칸 ${m.n}개에 현재 후보로 실제 채울 수 있는 조합은 ${josa(combos(m.combos), '이에요/예요')}. 각 칸에 숫자를 하나씩 배치해 보면, 어떤 배치에도 쓰이지 않는 후보가 있어요. ${elims(s)}` };
      case 'lockedCandidates':
        return { title: t, nudge: `${house(m.house)}에서 숫자 ${josa(m.d, '이/가')} 갈 수 있는 자리를 보세요.`,
          detail: `${house(m.house)}에서 숫자 ${josa(m.d, '은/는')} ${cells(m.cells)} 중 한 곳에 들어가야 해요. 이 칸들은 모두 ${house(m.house2)}에도 속하니, ${house(m.house2)}의 나머지 칸에는 ${josa(m.d, '이/가')} 올 수 없어요. ${elims(s)}` };
      case 'cagePointing':
        return { title: t, nudge: `합 ${m.sum} 케이지가 반드시 써야 하는 숫자가 있어요.`,
          detail: `합 ${m.sum} 케이지의 가능한 조합(${combos(m.combos)})에는 모두 ${josa(m.d, '이/가')} 들어 있어요. 그런데 케이지 안에서 ${josa(m.d, '이/가')} 갈 수 있는 칸(${cells(m.cells)})은 모두 ${house(m.house)}에 있어요. 그러니 ${house(m.house)}의 다른 칸에는 ${josa(m.d, '이/가')} 올 수 없어요. ${elims(s)}` };
      case 'nakedSubset': {
        const u = 'house' in m.unit ? house(m.unit.house) : `합 ${m.unit.cageSum} 케이지`;
        return { title: t, nudge: `${u}에서 후보가 ${m.n}개로 똑같이 묶인 칸 ${m.n}개를 찾아보세요.`,
          detail: `${cells(m.cells)}의 후보는 ${digits(m.digits)}뿐이에요. ${m.n}칸에 숫자 ${m.n}개이니 이 숫자들은 이 칸들이 나눠 가져요. ${u}의 다른 칸에서 ${josa(digits(m.digits), '을/를')} 지울 수 있어요. ${elims(s)}` };
      }
      case 'hiddenSubset':
        return { title: t, nudge: `${house(m.house)}에서 숫자 ${digits(m.digits)}의 자리를 보세요.`,
          detail: `${house(m.house)}에서 숫자 ${josa(digits(m.digits), '은/는')} ${cells(m.cells)}에만 들어갈 수 있어요. ${m.n}개 숫자가 ${m.n}칸을 차지하므로 이 칸들의 다른 후보는 지울 수 있어요. ${elims(s)}` };
      case 'cageConflict':
        return { title: t, nudge: `${house(m.house)} 안에 함께 있는 두 케이지의 조합을 비교해 보세요.`,
          detail: `합 ${m.sumA} 케이지와 합 ${m.sumB} 케이지는 모두 ${house(m.house)} 안에 있어서 같은 숫자를 쓸 수 없어요. 합 ${m.sumB} 케이지의 조합(${combos(m.combosB)}) 중 적어도 하나와 함께 쓸 수 있는 합 ${m.sumA} 케이지의 조합은 ${combos(m.combosA)}뿐이에요. ${elims(s)}` };
      case 'fish': {
        const L = m.byRow ? '행' : '열', C = m.byRow ? '열' : '행';
        const ls = m.lines.map((x) => `${x + 1}${L}`).join(', '), cs = m.cover.map((x) => `${x + 1}${C}`).join(', ');
        return { title: t, nudge: `숫자 ${josa(m.d, '이/가')} 들어갈 자리가 ${m.n}줄에서 똑같이 ${m.n}곳으로 정렬돼 있어요.`,
          detail: `${ls}에서 숫자 ${josa(m.d, '은/는')} ${cs} 위에만 올 수 있어요. ${m.n}줄에 각각 하나씩 ${josa(m.d, '이/가')} 들어가야 하니 ${cs}의 ${josa(m.d, '은/는')} 모두 이 ${m.n}줄이 차지해요. 그 ${C}들의 다른 칸에서는 ${josa(m.d, '을/를')} 지울 수 있어요. ${elims(s)}` };
      }
      case 'xyWing':
        return { title: t, nudge: '후보가 두 개뿐인 세 칸이 날개 모양으로 연결돼 있어요.',
          detail: `중심은 ${cell(m.p)}(후보 ${m.x}·${m.y})이고, 날개는 ${cell(m.a)}(후보 ${m.x}·${m.z})과 ${cell(m.b)}(후보 ${m.y}·${m.z})이에요. 중심이 ${josa(m.x, '이면/면')} ${cell(m.a)} = ${m.z}, 중심이 ${josa(m.y, '이면/면')} ${cell(m.b)} = ${m.z}. 어느 쪽이든 ${josa(m.z, '이/가')} 양 날개 중 하나에 들어가니, 두 날개를 모두 보는 칸에서 ${josa(m.z, '을/를')} 지울 수 있어요. ${elims(s)}` };
    }
  },
};
