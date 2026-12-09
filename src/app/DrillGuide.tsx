import { useState } from 'react';
import type { Drill, DrillId } from '../game/drills';
import { useLang, type Dict } from './i18n';

const MIN_POWER = 0.5;
const MAX_POWER = 8;

/**
 * Atış rehberi: liste penceresi ve seçili atışın masa üstündeki bilgi kartı.
 * Kart; atışın adını, nasıl oynanacağını, önerilen gücü ve falsoyu gösterir.
 */
export function DrillGuide({
  open,
  active,
  drills,
  busy,
  onPick,
  onSetup,
  onDemo,
  onClose,
  onLeave,
  corner,
}: {
  open: boolean;
  active: Drill | null;
  drills: readonly Drill[];
  busy: boolean;
  onPick: (id: DrillId) => void;
  onSetup: () => void;
  onDemo: () => void;
  onClose: () => void;
  onLeave: () => void;
  corner: 'tl' | 'tr' | 'bl' | 'br';
}) {
  const { t } = useLang();
  const [details, setDetails] = useState(false);
  return (
    <>
      {active && !open && (
        <aside className={`drill-card ${corner}`} data-testid="drill-card">
          <div className="drill-head">
            <strong>{t.drills[active.id].name}</strong>
            {active.confidence === 'approximate' && <span className="badge">{t.guide.approx}</span>}
            <button
              type="button"
              className="icon info"
              aria-label={t.guide.details}
              aria-expanded={details}
              onClick={() => {
                setDetails((v) => !v);
              }}
            >
              ⓘ
            </button>
            <button type="button" className="icon" aria-label={t.guide.leave} onClick={onLeave}>
              ×
            </button>
          </div>
          {details && <p>{t.drills[active.id].how}</p>}
          <p className="drill-rec">{recommendation(t, active)}</p>
          <div className="drill-actions">
            <button type="button" onClick={onDemo} disabled={busy} data-testid="drill-demo">
              ▶ {t.guide.show}
            </button>
            <button type="button" onClick={onSetup} disabled={busy}>
              ⟲ {t.guide.setup}
            </button>
          </div>
        </aside>
      )}

      {open && (
        <div className="sheet-backdrop" role="presentation" onClick={onClose}>
          <section
            className="sheet guide"
            role="dialog"
            aria-modal="true"
            aria-label={t.guide.title}
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <h2>{t.guide.title}</h2>
            <p className="guide-intro">{t.guide.intro}</p>
            <div className="drill-list">
              {drills.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className="drill-item"
                  data-testid={`drill-${d.id}`}
                  onClick={() => {
                    onPick(d.id);
                  }}
                >
                  <span className="drill-name">
                    {t.drills[d.id].name}
                    {d.confidence === 'approximate' && (
                      <span className="badge">{t.guide.approx}</span>
                    )}
                  </span>
                  <span className="drill-desc">{t.drills[d.id].desc}</span>
                </button>
              ))}
            </div>
            <p className="guide-note">{t.guide.missing}</p>
            <button type="button" className="ghost" onClick={onClose}>
              {t.guide.close}
            </button>
          </section>
        </div>
      )}
    </>
  );
}

function recommendation(t: Dict, d: Drill): string {
  const pct = Math.round(((d.shot.speed - MIN_POWER) / (MAX_POWER - MIN_POWER)) * 100);
  const parts: string[] = [];
  if (Math.abs(d.shot.height) >= 0.05) parts.push(d.shot.height > 0 ? t.spin.follow : t.spin.draw);
  if (Math.abs(d.shot.side) >= 0.05) parts.push(d.shot.side > 0 ? t.spin.right : t.spin.left);
  return t.guide.recommended(pct, parts.length ? parts.join(' + ') : t.spin.center);
}
