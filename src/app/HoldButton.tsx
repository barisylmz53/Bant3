import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Basılı tutuldukça tekrarlayan düğme (dokunmatik ince nişan için).
 * İlk basışta bir kez, 350 ms sonra 40 ms aralıkla tekrarlar.
 */
export function HoldButton({
  onStep,
  disabled,
  label,
  children,
}: {
  onStep: () => void;
  disabled: boolean;
  label: string;
  children: ReactNode;
}) {
  const timer = useRef<number | null>(null);
  const step = useRef(onStep);
  useEffect(() => {
    step.current = onStep;
  }, [onStep]);

  const stop = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      window.clearInterval(timer.current);
      timer.current = null;
    }
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);

  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        step.current();
        stop();
        timer.current = window.setTimeout(() => {
          timer.current = window.setInterval(() => {
            step.current();
          }, 40);
        }, 350);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          step.current();
        }
      }}
    >
      {children}
    </button>
  );
}
