import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { useLang } from './i18n';
import { powerPercent, speedFromFraction, stepPower } from './power';

/**
 * Güç çubuğu. Değer ıstaka topu hızıdır [m/s]; çubuk ve yüzde karesel eşlemeyle
 * gösterilir (bkz. power.ts). Yönünü kendi boyutundan anlar: yüksekliği genişliğinden büyükse
 * dikeydir (telefonda sağ kenar), değilse yataydır (masaüstü). Sürükleme,
 * dokunma ve klavye (ok tuşları, Home/End) ile çalışır.
 */
export function PowerBar({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled: boolean;
}) {
  const { t } = useLang();
  const dragging = useRef(false);
  const pct = powerPercent(value);

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const vertical = rect.height > rect.width;
    const f = vertical
      ? 1 - (e.clientY - rect.top) / rect.height
      : (e.clientX - rect.left) / rect.width;
    const k = Math.min(Math.max(f, 0), 1);
    onChange(speedFromFraction(Math.round(k * 100) / 100));
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 1;
    let next: number;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = stepPower(value, step);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = stepPower(value, -step);
    else if (e.key === 'Home') next = speedFromFraction(0);
    else if (e.key === 'End') next = speedFromFraction(1);
    else return;
    e.preventDefault();
    e.stopPropagation();
    onChange(next);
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
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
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
