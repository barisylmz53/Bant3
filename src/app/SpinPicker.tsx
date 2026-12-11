import { useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLang, type Dict } from './i18n';
import { clampSpin, type Spin } from './spin';

const SIZE = 96;
/** Dokunurken ekranın ortasında gösterilen büyük top */
const LOUPE = 168;

/** Topun önden görünüşü: sürüklenen nokta ıstakanın vuracağı yerdir. */
export function SpinPicker({
  value,
  onChange,
  disabled,
}: {
  value: Spin;
  onChange: (s: Spin) => void;
  disabled: boolean;
}) {
  const dragging = useRef(false);
  /** Parmak topu kapattığı için dokunurken büyük önizleme gösterilir */
  const [loupe, setLoupe] = useState(false);
  const release = () => {
    dragging.current = false;
    setLoupe(false);
  };
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const side = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const height = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    onChange(clampSpin(side, height));
  };
  const dotX = ((value.side + 1) / 2) * SIZE;
  const dotY = ((1 - value.height) / 2) * SIZE;
  const { t } = useLang();
  const label = describe(value, t);

  return (
    <div className="spin">
      <div
        className={disabled ? 'spin-ball disabled' : 'spin-ball'}
        data-testid="spin-picker"
        role="slider"
        aria-label={t.spin.aria}
        aria-valuetext={label}
        style={{ width: SIZE, height: SIZE }}
        onPointerDown={(e) => {
          dragging.current = true;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // yakalama desteklenmiyorsa sürükleme yine çalışır
          }
          if (e.pointerType === 'touch' && !disabled) setLoupe(true);
          pick(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) pick(e);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onDoubleClick={() => {
          if (!disabled) onChange({ side: 0, height: 0 });
        }}
      >
        <div className="spin-limit" />
        <div className="spin-cross" />
        <div className="spin-dot" style={{ left: dotX, top: dotY }} />
      </div>
      <small data-testid="spin-value">{label}</small>
      {loupe &&
        createPortal(
          <div className="spin-loupe" data-testid="spin-loupe" aria-hidden="true">
            <div className="spin-ball" style={{ width: LOUPE, height: LOUPE }}>
              <div className="spin-limit" />
              <div className="spin-cross" />
              <div
                className="spin-dot big"
                style={{
                  left: ((value.side + 1) / 2) * LOUPE,
                  top: ((1 - value.height) / 2) * LOUPE,
                }}
              />
            </div>
            <span>{label}</span>
          </div>,
          document.body,
        )}
    </div>
  );
}

function describe(s: Spin, t: Dict): string {
  const parts: string[] = [];
  if (Math.abs(s.height) >= 0.05) parts.push(s.height > 0 ? t.spin.follow : t.spin.draw);
  if (Math.abs(s.side) >= 0.05) parts.push(s.side > 0 ? t.spin.right : t.spin.left);
  return parts.length ? parts.join(' + ') : t.spin.center;
}
