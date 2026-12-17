import type { ReactNode } from 'react';
import type { Hint } from '../engine/hint';
import { useI18n } from '../i18n';
import { IconClose } from './icons';

/** level 1 = free pointer, level 2 = full explanation. `paid` once a token was spent on this hint. */
export interface HintView { hint: Hint; level: 1 | 2; step: number; paid: boolean; out?: 'level' | 'apply' }

/** Pointers and corrections are free; explanations and applying a logic step cost one daily token. */
export const costsToken = (h: Hint) => h.kind === 'logic' || h.kind === 'reveal';

export function HintPanel({ view, tokens, adBusy, onLevel, onStep, onApply, onClose, onWatchAd }: {
  view: HintView;
  tokens: number;
  adBusy: boolean;
  onLevel: (l: 1 | 2) => void;
  onStep: (k: number) => void;
  onApply: () => void;
  onClose: () => void;
  onWatchAd: () => void;
}) {
  const { t, h: hl } = useI18n();
  const T = t.hint;
  const h = view.hint;

  if (view.out) {
    return (
      <section className="hint" aria-live="polite">
        <header>
          <h3>{T.outTitle}</h3>
          <button className="icon-btn" aria-label={T.close} onClick={onClose}><IconClose /></button>
        </header>
        <p>{T.outBody}</p>
        <div className="hint-actions">
          <button className="btn" onClick={() => onLevel(1)}>{t.common.back}</button>
          <button className="btn primary" onClick={onWatchAd} disabled={adBusy}>{adBusy ? T.adLoading : T.watchAd}</button>
        </div>
      </section>
    );
  }

  let badge = '', title = '', body = '', applyLabel = T.apply;
  let stepper: ReactNode = null;
  if (h.kind === 'mistake') {
    badge = T.check; title = T.mistakeTitle;
    body = view.level === 1 ? T.mistakeL1 : T.mistakeL2(h.cells.map(hl.cell).join(', '));
    applyLabel = T.eraseWrong;
  } else if (h.kind === 'badNote') {
    badge = T.check; title = T.badNoteTitle;
    body = view.level === 1 ? T.badNoteL1 : T.badNoteL2(h.cells.slice(0, 6).map(hl.cell).join(', ') + (h.cells.length > 6 ? ' …' : ''));
    applyLabel = T.restoreNotes;
  } else if (h.kind === 'reveal') {
    badge = T.reveal; title = T.revealTitle;
    body = `${hl.cell(h.target.cell)} = ${h.target.digit}`;
  } else if (h.kind === 'done') {
    title = T.doneTitle;
  } else {
    const n = h.chain.length;
    const r = h.chain.map((s) => hl.render(s));
    const names = [...new Set(r.map((x) => x.title))];
    badge = T.tiers[h.tier];
    if (view.level === 1) {
      title = names.length > 1 ? names.slice(-2).join(' → ') : names[0];
      body = h.more ? T.longIntro(r[0].nudge, n) : n > 1 ? T.chainIntro(r[0].nudge, n) : r[n - 1].nudge;
    } else {
      const s = r[view.step];
      title = s.title;
      body = s.detail;
      if (n > 1) {
        stepper = (
          <div className="stepper">
            <button className="btn ghost sm" disabled={view.step === 0} onClick={() => onStep(view.step - 1)}>{T.prev}</button>
            <div className="dots" aria-label={T.steps(view.step + 1, n)}>
              {h.chain.map((_, k) => <span key={k} className={k === view.step ? 'on' : k < view.step ? 'past' : ''} />)}
            </div>
            <button className="btn ghost sm" disabled={view.step === n - 1} onClick={() => onStep(view.step + 1)}>{T.next}</button>
          </div>
        );
      }
      if (view.step === n - 1 && h.target) applyLabel = T.place(hl.cell(h.target.cell), h.target.digit);
      else applyLabel = h.more ? T.applyBite(n) : n > 1 ? T.applyAll(n) : T.apply;
    }
  }
  const tierCls = h.kind === 'logic' ? ' t' + h.tier : '';
  const showTokens = costsToken(h) && !view.paid;
  return (
    <section className="hint" aria-live="polite">
      <header>
        {badge && <span className={'badge' + tierCls}>{badge}</span>}
        <h3>{title}</h3>
        {h.kind === 'logic' && view.level === 2 && h.chain.length > 1 && <span className="count">{T.steps(view.step + 1, h.chain.length)}</span>}
        <button className="icon-btn" aria-label={T.close} onClick={onClose}><IconClose /></button>
      </header>
      <p>{body}</p>
      {stepper}
      <div className="hint-actions">
        {view.level === 1 && h.kind !== 'reveal' && h.kind !== 'done' && <button className="btn" onClick={() => onLevel(2)} data-tour="hint-more">{T.showMore}</button>}
        {h.kind !== 'done' && <button className="btn primary" onClick={onApply}>{applyLabel}</button>}
      </div>
      {showTokens && <p className="hint-foot">{T.tokens(tokens)}</p>}
      {h.kind === 'logic' && h.more > 0 && view.level === 2 && <p className="hint-foot">{T.more(h.more)}</p>}
      {h.kind === 'logic' && view.level === 2 && (
        <p className="hint-foot">{T.techs([...new Set(h.chain.map((s) => hl.tech[s.tech]))].join(', '))}</p>
      )}
    </section>
  );
}
