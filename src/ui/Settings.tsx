import type { Settings } from '../state/game';
import { IconClose } from './icons';

const ROWS: { key: keyof Settings; label: string; desc: string }[] = [
  { key: 'mistakeCheck', label: '오답 바로 표시', desc: '정답과 다른 숫자를 즉시 표시하고 실수를 세요.' },
  { key: 'autoClean', label: '메모 자동 정리', desc: '숫자를 놓으면 같은 줄·박스·케이지 메모에서 지워요.' },
  { key: 'highlightPeers', label: '관련 칸 강조', desc: '선택한 칸의 행·열·박스·케이지를 옅게 칠해요.' },
  { key: 'highlightSame', label: '같은 숫자 강조', desc: '선택한 칸과 같은 숫자를 강조해요.' },
  { key: 'showTimer', label: '타이머 보기', desc: '' },
];

export function SettingsSheet({ s, onChange, onClose }: { s: Settings; onChange: (s: Settings) => void; onClose: () => void }) {
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog sheet" role="dialog" aria-modal="true" aria-label="설정" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head"><h3>설정</h3><button className="icon-btn" aria-label="닫기" onClick={onClose}><IconClose /></button></header>
        <div className="set-row">
          <div><strong>화면 테마</strong></div>
          <div className="seg">
            {(['system', 'light', 'dark'] as const).map((t) => (
              <button key={t} className={s.theme === t ? 'on' : ''} onClick={() => onChange({ ...s, theme: t })}>{t === 'system' ? '자동' : t === 'light' ? '밝게' : '어둡게'}</button>
            ))}
          </div>
        </div>
        {ROWS.map((r) => (
          <label key={r.key} className="set-row">
            <div><strong>{r.label}</strong>{r.desc && <small>{r.desc}</small>}</div>
            <input type="checkbox" className="switch" checked={Boolean(s[r.key])} onChange={(e) => onChange({ ...s, [r.key]: e.target.checked })} />
          </label>
        ))}
      </div>
    </div>
  );
}
