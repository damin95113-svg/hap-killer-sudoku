// Tutorials and guidance: first-run slides, tip sheets, spotlight coach marks, install sheet, generation overlay.
import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { IconBulb, IconClose } from './icons';
import { muteTuts } from '../state/prefs';

interface Slide { title: string; body: string }

function Dots({ n, k }: { n: number; k: number }) {
  return <div className="dots" aria-hidden="true">{Array.from({ length: n }, (_, i) => <span key={i} className={i === k ? 'on' : i < k ? 'past' : ''} />)}</div>;
}

/** Small illustrations for the first-run slides. */
function Art({ k }: { k: number }) {
  if (k === 0) {
    return (
      <svg viewBox="0 0 120 120" className="tut-art" aria-hidden="true">
        <rect x="6" y="6" width="108" height="108" rx="26" className="ta-bg" />
        <rect x="24" y="24" width="72" height="72" rx="12" className="ta-cage" />
        <text x="32" y="48" className="ta-sum">45</text>
      </svg>
    );
  }
  if (k === 1) {
    // a 3-cell L-shaped cage summing to 12 with digits 3 · 4 · 5
    return (
      <svg viewBox="0 0 180 120" className="tut-art" aria-hidden="true">
        {[0, 1, 2].map((c) => [0, 1].map((r) => <rect key={`${c}${r}`} x={10 + c * 54} y={8 + r * 54} width="52" height="52" rx="6" className="ta-cell" />))}
        <path d="M14 12 H 114 V 58 H 60 V 112 H 14 Z" className="ta-cage-line" />
        <text x="19" y="27" className="ta-small">12</text>
        <text x="36" y="44" className="ta-digit">3</text>
        <text x="90" y="44" className="ta-digit">4</text>
        <text x="36" y="98" className="ta-digit">5</text>
      </svg>
    );
  }
  if (k === 2) {
    return (
      <svg viewBox="0 0 200 84" className="tut-art" aria-hidden="true">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d, i) => (
          <g key={d}>
            <rect x={4 + i * 21.5} y="8" width="20" height="30" rx="4" className="ta-cell" />
            <text x={14 + i * 21.5} y="29" className="ta-mini">{d}</text>
          </g>
        ))}
        <text x="100" y="74" className="ta-eq">= 45</text>
      </svg>
    );
  }
  return (
    <div className="tut-art bulb" aria-hidden="true"><IconBulb /></div>
  );
}

export function Onboarding({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  const { t } = useI18n();
  const slides = t.tut.onboarding;
  const [k, setK] = useState(0);
  const last = k === slides.length - 1;
  return (
    <div className="scrim tut-scrim">
      <div className="dialog tut" role="dialog" aria-modal="true" aria-labelledby="tut-title">
        <button className="icon-btn tut-x" aria-label={t.common.skip} onClick={onSkip}><IconClose /></button>
        <Art k={k} />
        <h3 id="tut-title">{slides[k].title}</h3>
        <p>{slides[k].body}</p>
        <Dots n={slides.length} k={k} />
        <button className="tut-never" onClick={() => { muteTuts(); onSkip(); }}>{t.tut.never}</button>
        <div className="row-end">
          {k > 0 && <button className="btn ghost" onClick={() => setK(k - 1)}>{t.common.back}</button>}
          {last
            ? <button className="btn primary grow" onClick={onStart}>{t.tut.start}</button>
            : <button className="btn primary grow" onClick={() => setK(k + 1)}>{t.common.next}</button>}
        </div>
      </div>
    </div>
  );
}

export function TipSheet({ slides, onDone, icon }: { slides: Slide[]; onDone: () => void; icon?: ReactNode }) {
  const { t } = useI18n();
  const [k, setK] = useState(0);
  const last = k === slides.length - 1;
  return (
    <div className="scrim" onClick={onDone}>
      <div className="dialog tip" role="dialog" aria-modal="true" aria-labelledby="tip-title" onClick={(e) => e.stopPropagation()}>
        {icon}
        <h3 id="tip-title">{slides[k].title}</h3>
        <p>{slides[k].body}</p>
        {slides.length > 1 && <Dots n={slides.length} k={k} />}
        <button className="tut-never" onClick={() => { muteTuts(); onDone(); }}>{t.tut.never}</button>
        <div className="row-end">
          {!last && <button className="btn ghost" onClick={onDone}>{t.common.skip}</button>}
          <button className="btn primary" onClick={() => (last ? onDone() : setK(k + 1))}>{last ? t.common.ok : t.common.next}</button>
        </div>
      </div>
    </div>
  );
}

export interface CoachStep { target: string; title: string; body: string }

/** Spotlight tour: dims the screen, cuts a hole around the target element and explains it. */
export function Coach({ steps, onDone }: { steps: CoachStep[]; onDone: () => void }) {
  const { t } = useI18n();
  const [k, setK] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const s = steps[k];
  useLayoutEffect(() => {
    const upd = () => {
      const el = document.querySelector(s.target);
      setVp({ w: window.innerWidth, h: window.innerHeight });
      if (!el) { setRect(null); return; }
      const r = el.getBoundingClientRect();
      const MIN = 52; // tiny targets (a cage sum) get a comfortable spotlight
      const w = Math.max(r.width, MIN), h = Math.max(r.height, MIN);
      setRect(new DOMRect(r.left + r.width / 2 - w / 2, r.top + r.height / 2 - h / 2, w, h));
    };
    document.querySelector(s.target)?.scrollIntoView({ block: 'nearest' });
    upd();
    window.addEventListener('resize', upd);
    window.addEventListener('scroll', upd, true);
    return () => { window.removeEventListener('resize', upd); window.removeEventListener('scroll', upd, true); };
  }, [s.target]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);
  const last = k === steps.length - 1;
  const next = () => (last ? onDone() : setK(k + 1));
  const pad = 6, tipW = Math.min(340, vp.w - 24);
  let tipStyle: React.CSSProperties = { left: (vp.w - tipW) / 2, top: vp.h / 2 - 90, width: tipW };
  if (rect) {
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - tipW / 2), vp.w - tipW - 12);
    const below = rect.bottom + pad + 12;
    const roomBelow = vp.h - below, roomAbove = rect.top - pad - 12;
    if (roomBelow >= 190 || roomBelow >= roomAbove) tipStyle = { left, top: Math.min(below, vp.h - 190), width: tipW };
    else tipStyle = { left, bottom: vp.h - rect.top + pad + 12, width: tipW };
    // target fills the screen (e.g. the board on phones): float the card over its lower part
    if (roomBelow < 150 && roomAbove < 150) tipStyle = { left, bottom: 16, width: tipW };
  }
  return (
    <div className="coach" onClick={next}>
      {rect
        ? <div className="coach-hole" style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
        : <div className="coach-dim" />}
      <div className="coach-tip" style={tipStyle} role="dialog" aria-modal="true" aria-live="polite" onClick={(e) => e.stopPropagation()}>
        <strong>{s.title}</strong>
        <p>{s.body}</p>
        <button className="tut-never" onClick={() => { muteTuts(); onDone(); }}>{t.tut.never}</button>
        <div className="coach-foot">
          <span className="muted">{steps.length > 1 ? t.tut.stepOf(k + 1, steps.length) : ''}</span>
          {!last && <button className="btn ghost sm" onClick={onDone}>{t.common.skip}</button>}
          <button className="btn primary sm" onClick={next} autoFocus>{last ? t.common.done : t.common.next}</button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- install (add to home screen)
export interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
export function isStandalone() {
  try { return matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true; } catch { return false; }
}
export function InstallSheet({ evt, onClose }: { evt: InstallEvent | null; onClose: () => void }) {
  const { t } = useI18n();
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const text = ios ? t.install.ios : android ? t.install.android : t.install.desktop;
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog tip" role="dialog" aria-modal="true" aria-labelledby="inst-title" onClick={(e) => e.stopPropagation()}>
        <Art k={0} />
        <h3 id="inst-title">{t.install.title}</h3>
        <p>{text}</p>
        <div className="row-end">
          <button className="btn ghost" onClick={onClose}>{t.common.close}</button>
          {evt && <button className="btn primary" onClick={async () => { try { await evt.prompt(); await evt.userChoice; } catch { /* ignore */ } onClose(); }}>{t.install.button}</button>}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- endless generation progress
export function GenOverlay({ level, attempt, onCancel }: { level: number; attempt: number; onCancel: () => void }) {
  const { t } = useI18n();
  const [slow, setSlow] = useState(false);
  useEffect(() => { const id = setTimeout(() => setSlow(true), 4000); return () => clearTimeout(id); }, []);
  return (
    <div className="scrim gen-scrim">
      <div className="dialog gen" role="dialog" aria-modal="true" aria-labelledby="gen-title" aria-busy="true">
        <div className="gen-grid" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ animationDelay: `${(i * 137) % 900}ms` }} />)}</div>
        <h3 id="gen-title">{t.gen.title}</h3>
        <p>{t.gen.body(t.levels[level])}</p>
        <p className="muted gen-att">{t.gen.attempt(attempt)}{slow ? ` · ${t.gen.slow}` : ''}</p>
        <div className="row-end"><button className="btn" onClick={onCancel}>{t.common.cancel}</button></div>
      </div>
    </div>
  );
}
