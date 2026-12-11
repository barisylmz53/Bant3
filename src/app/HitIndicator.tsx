import { fullnessClass, type AimHit } from '../game/aim';
import { BALL_COLORS } from '../render/drawScene';
import { fullnessText, useLang } from './i18n';

const R = 34;
const W = 2 * R * 3;
const H = 2 * R + 12;

/**
 * Önden görünüş: hedef top ve önüne binen ıstaka topu. Örtüşme, topa ne kadar
 * dolu çarpılacağını gösterir (tam dolu: tam örtüşme, ince: kenar teması).
 */
export function HitIndicator({
  hit,
  cueBall,
  idle = false,
}: {
  hit: AimHit | null;
  cueBall: number;
  /** Toplar hareket ederken: gösterge boş kalır */
  idle?: boolean;
}) {
  const { t } = useLang();
  const cx = W / 2;
  const cy = H / 2;
  const offset = hit ? (1 - hit.fullness) * 2 * R * (hit.side === 'left' ? -1 : 1) : 0;
  const target = hit ? (BALL_COLORS[hit.ball] ?? '#fff') : 'transparent';
  const cue = BALL_COLORS[cueBall] ?? '#fff';
  const label = idle ? '—' : hit ? fullnessText(t, fullnessClass(hit.fullness)) : t.hit.none;
  const sideText = hit
    ? hit.side === 'center'
      ? t.hit.center
      : hit.side === 'left'
        ? t.hit.left
        : t.hit.right
    : '';
  const cut = hit ? Math.round((hit.cutAngle * 180) / Math.PI) : 0;

  return (
    <div className="hit-indicator" data-testid="hit-indicator">
      <svg width={W} height={H} viewBox={`0 0 ${String(W)} ${String(H)}`} aria-hidden="true">
        <defs>
          <radialGradient id="hi-shine" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {hit ? (
          <>
            <circle cx={cx} cy={cy} r={R} fill={target} opacity={0.9} />
            <circle cx={cx} cy={cy} r={R} fill="url(#hi-shine)" />
            <circle
              cx={cx + offset}
              cy={cy}
              r={R}
              fill={cue}
              fillOpacity={0.45}
              stroke="#fff"
              strokeWidth={1.5}
            />
            <circle cx={cx + offset} cy={cy} r={3} fill="#222" />
          </>
        ) : (
          <circle
            cx={cx}
            cy={cy}
            r={R}
            fill="none"
            stroke="rgba(255,255,255,0.25)"
            strokeDasharray="4 5"
          />
        )}
      </svg>
      <div className="hit-text">
        <strong data-testid="hit-label">{label}</strong>
        {hit && !idle && (
          <small>
            {t.balls[hit.ball]} · {sideText} · {cut}°
          </small>
        )}
      </div>
    </div>
  );
}
