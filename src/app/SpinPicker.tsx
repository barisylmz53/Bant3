import type { PointerEvent } from 'react';
import { MAX_TIP_OFFSET } from '../physics';

export interface Spin {
  /** + sağ falso, yarıçap cinsinden */
  readonly side: number;
  /** + üst (takip), − alt (geri), yarıçap cinsinden */
  readonly height: number;
}

const SIZE = 96;

/** Topun önden görünüşü: tıklanan nokta ıstakanın vuracağı yerdir. */
export function SpinPicker({
  value,
  onChange,
  disabled,
}: {
  value: Spin;
  onChange: (s: Spin) => void;
  disabled: boolean;
}) {
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    let side = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    let height = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    const r = Math.hypot(side, height);
    if (r > MAX_TIP_OFFSET) {
      side = (side / r) * MAX_TIP_OFFSET;
      height = (height / r) * MAX_TIP_OFFSET;
    }
    onChange({ side: round2(side), height: round2(height) });
  };
  const dotX = ((value.side + 1) / 2) * SIZE;
  const dotY = ((1 - value.height) / 2) * SIZE;

  return (
    <div className="spin">
      <div
        className="spin-ball"
        data-testid="spin-picker"
        role="slider"
        aria-label="Falso noktası"
        aria-valuetext={`yan ${String(value.side)}, yükseklik ${String(value.height)}`}
        style={{ width: SIZE, height: SIZE }}
        onPointerDown={pick}
      >
        <div className="spin-limit" />
        <div className="spin-dot" style={{ left: dotX, top: dotY }} />
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          onChange({ side: 0, height: 0 });
        }}
      >
        Ortala
      </button>
      <small data-testid="spin-value">
        yan {value.side.toFixed(2)} · yükseklik {value.height.toFixed(2)}
      </small>
    </div>
  );
}

const round2 = (x: number) => Math.round(x * 100) / 100;
