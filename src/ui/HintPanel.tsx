import type { ReactNode } from 'react';
import { TECHS } from '../engine/logic';
import type { Hint } from '../engine/hint';
import { cellKo } from '../engine/text';
import { IconClose } from './icons';

export interface HintView { hint: Hint; level: 1 | 2; step: number }

const TIER = ['', '기본', '중급', '고급', '전문가'];

export function HintPanel({ view, onLevel, onStep, onApply, onClose }: {
  view: HintView;
  onLevel: (l: 1 | 2) => void;
  onStep: (k: number) => void;
  onApply: () => void;
  onClose: () => void;
}) {
  const h = view.hint;
  let badge = '', title = '', body = '', applyLabel = '적용하기';
  let stepper: ReactNode = null;
  if (h.kind === 'mistake') {
    badge = '확인'; title = '틀린 숫자가 있어요';
    body = view.level === 1
      ? '논리를 이어가기 전에, 정답과 다른 숫자를 먼저 바로잡아야 해요. 자세히 보면 위치를 알려드려요.'
      : `${h.cells.map(cellKo).join(', ')}의 숫자가 정답과 달라요.`;
    applyLabel = '틀린 숫자 지우기';
  } else if (h.kind === 'badNote') {
    badge = '확인'; title = '메모에서 정답 후보가 빠졌어요';
    body = view.level === 1
      ? '어떤 칸의 메모에 정답 숫자가 들어 있지 않아요. 메모를 기준으로 풀면 막힐 수 있어요.'
      : `${h.cells.slice(0, 6).map(cellKo).join(', ')}${h.cells.length > 6 ? ' 외' : ''}의 메모를 다시 확인해 보세요.`;
    applyLabel = '메모 복구하기';
  } else if (h.kind === 'reveal') {
    badge = '공개'; title = '이 칸을 열어볼게요';
    body = `${cellKo(h.target.cell)} = ${h.target.digit}`;
  } else if (h.kind === 'done') {
    title = '모든 칸이 채워졌어요';
  } else {
    const n = h.chain.length;
    const last = h.chain[n - 1];
    const names = [...new Set(h.chain.map((s) => s.title))];
    badge = TIER[h.tier];
    if (view.level === 1) {
      title = names.length > 1 ? names.slice(-2).join(' → ') : names[0];
      const first = h.chain[0];
      body = h.more
        ? `긴 추론이 필요한 국면이에요. ${first.nudge} 먼저 후보를 줄이는 ${n}단계를 보여드릴게요.`
        : n > 1
          ? `${first.nudge} 이 단서부터 ${n}단계를 거치면 숫자 하나가 확정돼요.`
          : last.nudge;
    } else {
      const s = h.chain[view.step];
      title = s.title;
      body = s.detail;
      if (n > 1) {
        stepper = (
          <div className="stepper">
            <button className="btn ghost sm" disabled={view.step === 0} onClick={() => onStep(view.step - 1)}>이전</button>
            <div className="dots" aria-label={`${view.step + 1}/${n}단계`}>
              {h.chain.map((_, k) => <span key={k} className={k === view.step ? 'on' : k < view.step ? 'past' : ''} />)}
            </div>
            <button className="btn ghost sm" disabled={view.step === n - 1} onClick={() => onStep(view.step + 1)}>다음</button>
          </div>
        );
      }
      if (view.step === n - 1 && h.target) applyLabel = `${cellKo(h.target.cell)}에 ${h.target.digit} 놓기`;
      else applyLabel = h.more ? `후보 지우기 (${n}단계)` : n > 1 ? `${n}단계 모두 적용` : '적용하기';
    }
  }
  const tierCls = h.kind === 'logic' ? ' t' + h.tier : '';
  return (
    <section className="hint" aria-live="polite">
      <header>
        {badge && <span className={'badge' + tierCls}>{badge}</span>}
        <h3>{title}</h3>
        {h.kind === 'logic' && view.level === 2 && h.chain.length > 1 && <span className="count">{view.step + 1}/{h.chain.length}</span>}
        <button className="icon-btn" aria-label="힌트 닫기" onClick={onClose}><IconClose /></button>
      </header>
      <p>{body}</p>
      {stepper}
      <div className="hint-actions">
        {view.level === 1 && h.kind !== 'reveal' && h.kind !== 'done' && <button className="btn" onClick={() => onLevel(2)}>자세히 보기</button>}
        {h.kind !== 'done' && <button className="btn primary" onClick={onApply}>{applyLabel}</button>}
      </div>
      {h.kind === 'logic' && h.more > 0 && view.level === 2 && (
        <p className="hint-foot">적용하면 메모에 반영돼요. 숫자를 확정하기까지 {h.more > 8 ? '꽤 긴 추론이 이어져요' : `약 ${h.more}단계가 더 남았어요`}. 힌트를 다시 누르면 이어서 안내해요.</p>
      )}
      {h.kind === 'logic' && view.level === 2 && (
        <p className="hint-foot">사용 기법: {[...new Set(h.chain.map((s) => TECHS[s.tech].name))].join(', ')}</p>
      )}
    </section>
  );
}
