import { useState } from 'react';
import { combos, digitsOf } from '../engine/core';
import { IconBack } from './icons';

const SECTIONS: { tier: number; label: string; items: { name: string; body: string; ex?: string }[] }[] = [
  { tier: 0, label: '규칙', items: [
    { name: '킬러 스도쿠란', body: '일반 스도쿠처럼 각 행·열·3×3 박스에 1~9가 한 번씩 들어가요. 처음에 주어진 숫자 대신 점선으로 묶인 케이지와 그 합이 단서예요. 케이지 안에서는 같은 숫자를 두 번 쓸 수 없어요.' },
  ] },
  { tier: 1, label: '기본', items: [
    { name: '케이지 조합', body: '칸 수와 합이 정해지면 쓸 수 있는 숫자 조합이 제한돼요. 조합이 하나뿐인 경우를 외워 두면 출발이 빨라져요.', ex: '2칸 3 = 1+2 · 2칸 17 = 8+9 · 3칸 6 = 1+2+3 · 3칸 24 = 7+8+9 · 4칸 10 = 1+2+3+4 · 4칸 30 = 6+7+8+9' },
    { name: '45의 법칙', body: '행·열·박스 하나의 합은 항상 45예요. 영역 안에 완전히 들어간 케이지의 합을 45에서 빼면, 경계에 걸친 나머지 칸의 합이 나와요. 남는 칸이 하나면 바로 숫자가 정해져요.', ex: '한 박스 안 케이지 합이 38이면 → 남은 한 칸 = 45 − 38 = 7' },
    { name: '이니와 아웃니', body: '영역 안에 걸쳐 들어온 칸이 이니, 영역에 걸친 케이지 중 밖으로 삐져나간 칸이 아웃니예요. 걸친 케이지를 통째로 더하면 아웃니의 합을 구할 수 있어요.' },
    { name: '케이지 마지막 칸', body: '케이지의 칸이 하나만 남으면, 합에서 이미 놓인 숫자를 빼면 돼요.' },
    { name: '케이지 독점', body: '한 줄이나 박스 안에 통째로 들어간 케이지가 어떤 숫자를 반드시 쓴다면, 그 줄·박스의 다른 칸에는 그 숫자가 올 수 없어요.' },
    { name: '유일 후보 · 유일 자리', body: '후보가 하나 남은 칸, 또는 한 줄·박스 안에서 어떤 숫자가 갈 곳이 한 칸뿐인 경우예요.' },
  ] },
  { tier: 2, label: '중급', items: [
    { name: '45의 법칙 (여러 영역)', body: '두세 줄을 묶으면 90, 135처럼 45의 배수가 돼요. 박스 두 개, 네 개를 묶어도 같아요. 더 큰 영역에서 이니·아웃니가 하나 남는 경우를 찾아요.' },
    { name: '조합 배치 검사', body: '조합에 들어 있는 숫자라도, 다른 칸의 후보와 맞춰 보면 그 칸에는 올 수 없는 경우가 있어요. 각 칸에 숫자를 하나씩 실제로 배치해 봐요.' },
    { name: '케이지 필수 숫자', body: '케이지의 모든 조합에 들어 있는 숫자가 케이지 안에서 갈 수 있는 칸이 한 줄(또는 박스)에 몰려 있으면, 그 줄의 다른 칸에서 지울 수 있어요.' },
    { name: '줄·박스 교차', body: '박스 안에서 어떤 숫자가 한 줄에만 올 수 있으면 그 줄의 나머지에서, 줄 안에서 한 박스에만 올 수 있으면 그 박스의 나머지에서 지워요.' },
    { name: '네이키드·히든 페어', body: '두 칸의 후보가 같은 두 숫자뿐이면 그 숫자는 두 칸이 나눠 가져요(네이키드). 두 숫자가 같은 두 칸에만 갈 수 있으면 그 칸의 다른 후보를 지워요(히든). 케이지 안에서도 통해요.' },
  ] },
  { tier: 3, label: '고급', items: [
    { name: '45의 법칙 · 합/차 제약', body: '이니나 아웃니가 두세 칸 남으면 그 칸들의 합(또는 이니 − 아웃니의 차)이 정해져요. 가상의 케이지처럼 다뤄서 후보를 줄여요. 같은 줄·박스·케이지에 있지 않은 칸끼리는 같은 숫자일 수도 있다는 점에 주의해요.', ex: '이니 − 아웃니 = 4 → 이니가 5라면 아웃니는 1' },
    { name: '케이지 조합 충돌', body: '같은 줄·박스에 함께 들어 있는 두 케이지는 숫자를 공유할 수 없어요. 상대 케이지의 어떤 조합과도 겹치는 조합은 버려요.' },
    { name: '네이키드·히든 트리플', body: '세 칸이 세 숫자를 나눠 갖는 경우예요. 각 칸에 세 숫자가 모두 있을 필요는 없어요.' },
  ] },
  { tier: 4, label: '전문가', items: [
    { name: 'X-윙 · 소드피시', body: '어떤 숫자가 두(세) 줄에서 똑같은 두(세) 열에만 올 수 있으면, 그 열의 다른 칸에서 그 숫자를 지워요.' },
    { name: 'XY-윙', body: '후보가 두 개인 세 칸이 중심과 두 날개로 이어지면, 두 날개를 모두 보는 칸에서 공통 숫자를 지워요.' },
  ] },
];

export function Guide({ onBack }: { onBack: () => void }) {
  const [size, setSize] = useState(3);
  const [sum, setSum] = useState(15);
  const min = (size * (size + 1)) / 2, max = (size * (19 - size)) / 2;
  const s = Math.min(Math.max(sum, min), max);
  const list = combos(size, s);
  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" aria-label="뒤로" onClick={onBack}><IconBack /></button>
        <div className="tb-title"><strong>전략 도감</strong><span>힌트가 쓰는 기법을 모두 모았어요</span></div>
      </header>
      <div className="page-body">
        <section className="card calc">
          <h2>조합 계산기</h2>
          <div className="calc-row">
            <label>칸 수
              <div className="seg">{[2, 3, 4, 5, 6, 7].map((n) => <button key={n} className={n === size ? 'on' : ''} onClick={() => setSize(n)}>{n}</button>)}</div>
            </label>
            <label>합 <strong className="calc-sum">{s}</strong>
              <input type="range" min={min} max={max} value={s} onChange={(e) => setSum(Number(e.target.value))} aria-label="합" />
            </label>
          </div>
          <div className="chips">{list.map((m) => <span key={m} className="chip static">{digitsOf(m).join('')}</span>)}</div>
          <p className="muted">{list.length === 1 ? '조합이 하나뿐이에요. 바로 쓸 수 있는 출발점!' : `${list.length}가지 조합 · 공통 숫자: ${digitsOf(list.reduce((a, b) => a & b, 511)).join(', ') || '없음'}`}</p>
        </section>
        {SECTIONS.map((sec) => (
          <section key={sec.label} className="guide-sec">
            <h2><span className={'badge t' + sec.tier}>{sec.label}</span></h2>
            {sec.items.map((it) => (
              <article key={it.name} className="card tech">
                <h3>{it.name}</h3>
                <p>{it.body}</p>
                {it.ex && <p className="ex">{it.ex}</p>}
              </article>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
