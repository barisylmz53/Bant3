import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { BALL_NAMES, openingLayout } from '../game/layout';
import { applyShot, currentCueBall, newMatch, type MatchState } from '../game/match';
import { describeOutcome, evaluateShot, type ShotOutcome } from '../game/rules';
import {
  DEFAULT_PARAMS,
  MATCH_TABLE,
  simulate,
  strike,
  type PhysicsParams,
  type SimulationResult,
  type WorldState,
} from '../physics';
import { drawScene, viewportFor } from '../render/drawScene';
import { frameAt, trailUntil } from '../render/playback';
import { toMeters } from '../render/viewport';
import { PhysicsPanel } from './PhysicsPanel';
import { SpinPicker, type Spin } from './SpinPicker';

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 520;
const SPEEDS = [0.25, 0.5, 1, 2, 4] as const;

interface Playback {
  readonly result: SimulationResult;
  readonly time: number;
  readonly playing: boolean;
  /** Vuruştan önceki maç durumu ve vuruşun sonucu */
  readonly before: MatchState;
  readonly outcome: ShotOutcome;
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState<WorldState>(() => openingLayout());
  const [startMatch, setStartMatch] = useState<MatchState>(() => newMatch());
  const [direction, setDirection] = useState(0.15);
  const [power, setPower] = useState(3);
  const [spin, setSpin] = useState<Spin>({ side: 0, height: 0 });
  const [speed, setSpeed] = useState<number>(1);
  const [params, setParams] = useState<PhysicsParams>(DEFAULT_PARAMS);
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [error, setError] = useState<string | null>(null);

  const busy = playback !== null && playback.time < playback.result.final.time;
  const shown = playback ? frameAt(playback.result, playback.time) : world;
  // Toplar durduğunda bir sonraki vuruşun başlangıcı: son vuruşun bitiş durumu.
  const resting = playback ? playback.result.final : world;
  // Maç durumu: vuruş bitince sonucu uygulanmış hâli (türetilmiş, efekt yok).
  const match = playback
    ? busy
      ? playback.before
      : applyShot(playback.before, playback.outcome)
    : startMatch;
  const CUE = currentCueBall(match);
  const shotCue = playback ? currentCueBall(playback.before) : CUE;

  // Oynatma döngüsü: gerçek zaman × hız kadar ilerler; fizik önceden hesaplandı.
  useEffect(() => {
    if (!playback?.playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * speed;
      last = now;
      setPlayback((p) => {
        if (!p) return p;
        const end = p.result.final.time;
        const time = Math.min(p.time + dt, end);
        return { ...p, time, playing: time < end };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [playback?.playing, speed]);

  const trails = useMemo(
    () =>
      playback
        ? playback.result.final.balls.map((_, i) => trailUntil(playback.result, i, playback.time))
        : [],
    [playback],
  );

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawScene(ctx, MATCH_TABLE, shown, {
      trails,
      ...(busy ? {} : { aim: { ball: CUE, direction, length: 0.6 } }),
    });
  }, [shown, trails, busy, direction, CUE]);

  const aimAt = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const cue = resting.balls[CUE];
    if (busy || !canvas || !ctx || !cue) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const [x, y] = toMeters(viewportFor(ctx, MATCH_TABLE), px, py);
    setDirection(Math.atan2(y - cue.position.y, x - cue.position.x));
  };

  const shoot = () => {
    const cue = resting.balls[CUE];
    if (busy || !cue || match.winner !== null) return;
    try {
      const shot = { direction, speed: power, side: spin.side, height: spin.height };
      const balls = resting.balls.map((b, i) =>
        i === CUE ? strike(cue.position, shot, params) : b,
      );
      const result = simulate({ time: 0, balls }, { frameEvery: 4, params });
      const outcome = evaluateShot(result.events, CUE);
      setError(null);
      setPlayback({ result, time: 0, playing: true, before: match, outcome });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const reset = () => {
    setPlayback(null);
    setWorld(openingLayout());
    setStartMatch(newMatch());
  };

  const summary = useMemo(() => {
    if (!playback) return null;
    const events = playback.result.events.filter((e) => e.time <= playback.time);
    const cushions = events.filter((e) => e.type === 'ballCushion' && e.ball === shotCue).length;
    const hits = events.filter(
      (e) => e.type === 'ballBall' && (e.a === shotCue || e.b === shotCue),
    ).length;
    const progress = `${BALL_NAMES[shotCue] ?? ''}: ${String(cushions)} bant, ${String(hits)} top teması`;
    return busy ? progress : `${progress}. ${describeOutcome(playback.outcome)}`;
  }, [playback, busy, shotCue]);

  const status = busy
    ? playback.playing
      ? 'Toplar hareket ediyor'
      : 'Duraklatıldı'
    : playback
      ? 'Toplar durdu'
      : 'Nişan al ve vur';
  const turn =
    match.winner !== null
      ? `${match.players[match.winner].name} kazandı!`
      : `Sıra: ${match.players[match.current].name} (${BALL_NAMES[currentCueBall(match)] ?? ''})`;

  return (
    <main className="app">
      <h1>Bant3</h1>
      <section className="scoreboard" data-testid="scoreboard">
        {match.players.map((p, i) => (
          <div
            key={p.name}
            className={i === match.current ? 'player active' : 'player'}
            data-testid={`score-${String(i)}`}
          >
            <span className={`chip ball-${String(p.cueBall)}`} />
            {p.name}: <strong>{match.scores[i]}</strong>
          </div>
        ))}
        <small>
          Hedef {match.target} · Istaka {match.innings} · Seri {match.run}
        </small>
      </section>
      <p data-testid="turn">{turn}</p>
      <p data-testid="status" aria-live="polite">
        {status}
      </p>
      <canvas
        ref={canvasRef}
        data-testid="table-canvas"
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        aria-label="Bilardo masası: nişan almak için fareyi hareket ettirin"
        onPointerMove={aimAt}
        onPointerDown={aimAt}
      />
      <p data-testid="shot-summary">{summary ?? ' '}</p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <section className="controls">
        <div className="control">
          <label htmlFor="power">Güç: {power.toFixed(1)} m/s</label>
          <input
            id="power"
            data-testid="power"
            type="range"
            min={0.5}
            max={8}
            step={0.1}
            value={power}
            disabled={busy}
            onChange={(e) => {
              setPower(Number(e.target.value));
            }}
          />
          <small>Yön: {((direction * 180) / Math.PI).toFixed(1)}°</small>
        </div>

        <SpinPicker value={spin} onChange={setSpin} disabled={busy} />

        <div className="control buttons">
          <button
            type="button"
            className="primary"
            onClick={shoot}
            disabled={busy || match.winner !== null}
          >
            Vur
          </button>
          <button
            type="button"
            disabled={!busy}
            onClick={() => {
              setPlayback((p) => (p ? { ...p, playing: !p.playing } : p));
            }}
          >
            {playback?.playing ? 'Duraklat' : 'Devam'}
          </button>
          <button
            type="button"
            disabled={!busy}
            onClick={() => {
              setPlayback((p) => (p ? { ...p, time: p.result.final.time, playing: false } : p));
            }}
          >
            Sona atla
          </button>
          <button type="button" onClick={reset}>
            Yeni oyun
          </button>
          <label>
            Hız{' '}
            <select
              value={speed}
              onChange={(e) => {
                setSpeed(Number(e.target.value));
              }}
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <PhysicsPanel value={params} onChange={setParams} disabled={busy} />
    </main>
  );
}
