import { DEFAULT_PARAMS, type PhysicsParams } from '../physics';

type Key =
  | 'muSlide'
  | 'muRoll'
  | 'muSpin'
  | 'ballRestitution'
  | 'ballFriction'
  | 'cushionRestitution'
  | 'cushionFriction';

const FIELDS: readonly { key: Key; label: string; min: number; max: number; step: number }[] = [
  { key: 'muRoll', label: 'Yuvarlanma direnci (μr)', min: 0.002, max: 0.03, step: 0.001 },
  { key: 'muSlide', label: 'Kayma sürtünmesi (μs)', min: 0.05, max: 0.4, step: 0.01 },
  { key: 'muSpin', label: 'Falso sönümü (μsp)', min: 0.002, max: 0.05, step: 0.0005 },
  { key: 'cushionRestitution', label: 'Bant esnekliği (ec)', min: 0.5, max: 1, step: 0.01 },
  { key: 'cushionFriction', label: 'Bant sürtünmesi (μc)', min: 0, max: 0.5, step: 0.01 },
  { key: 'ballRestitution', label: 'Top-top esnekliği (eb)', min: 0.8, max: 1, step: 0.01 },
  { key: 'ballFriction', label: 'Top-top sürtünmesi (μb)', min: 0, max: 0.15, step: 0.005 },
];

/** Fizik parametrelerini denemek için panel. Değerler yalnızca bu oturumda geçerlidir. */
export function PhysicsPanel({
  value,
  onChange,
  disabled,
}: {
  value: PhysicsParams;
  onChange: (p: PhysicsParams) => void;
  disabled: boolean;
}) {
  return (
    <details className="physics" data-testid="physics-panel">
      <summary>Fizik ayarları (geliştirici)</summary>
      {FIELDS.map((f) => (
        <label key={f.key} className="param">
          <span>
            {f.label}:{' '}
            <strong>{value[f.key].toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}</strong>
          </span>
          <input
            type="range"
            min={f.min}
            max={f.max}
            step={f.step}
            value={value[f.key]}
            disabled={disabled}
            data-testid={`param-${f.key}`}
            onChange={(e) => {
              onChange({ ...value, [f.key]: Number(e.target.value) });
            }}
          />
        </label>
      ))}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          onChange(DEFAULT_PARAMS);
        }}
      >
        Varsayılana dön
      </button>
    </details>
  );
}
