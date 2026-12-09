import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { useLang } from './i18n';

/**
 * Güç çubuğu. Yönünü kendi boyutundan anlar: yüksekliği genişliğinden büyükse
 * dikeydir (telefonda sağ kenar), değilse yataydır (masaüstü). Sürükleme,
 * dokunma ve klavye (ok tuşları, Home/End) ile çalışır.
 */
export function PowerBar({
  value,
  min,
  max,
  onChange,
  disabled,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  disabled: boolean;
}) {
  const { t } = useLang();
  const dragging = useRef(false);
  const pct = Math.round(((value - min) / (max - min)) * 100);

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const vertical = rect.height > rect.width;
    const f = vertical
      ? 1 - (e.clientY - rect.top) / rect.height
      : (e.clientX - rect.left) / rect.width;
    const k = Math.min(Math.max(f, 0), 1);
    onChange(Math.round((min + k * (max - min)) * 10) / 10);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 1 : 0.1;
    let next: number;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = value + step;
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = value - step;
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    else return;
    e.preventDefault();
    e.stopPropagation();
    onChange(Math.round(Math.min(Math.max(next, min), max) * 10) / 10);
  };

  return (
    <div className="power">
      <span className="label">
        {t.game.power} <b data-testid="power-value">{pct}%</b>
      </span>
      <div
        className={disabled ? 'power-track disabled' : 'power-track'}
        data-testid="power"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={t.game.powerAria}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`%${String(pct)}`}
        aria-disabled={disabled}
        style={{ ['--fill' as string]: `${String(pct)}%` }}
        onKeyDown={disabled ? undefined : onKey}
        onPointerDown={(e) => {
          if (disabled) return;
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          pick(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current && !disabled) pick(e);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        <div className="power-fill" />
        <div className="power-thumb" />
      </div>
    </div>
  );
}
