import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { predictAim } from '../game/aim';
import { predictContact } from '../game/contact';
import { impactsBetween, impactsOf, type Impact } from '../game/impacts';
import { DRILLS, drillById, drillWorld, type DrillId } from '../game/drills';
import { ballAt, placeBall } from '../game/placement';
import { openingLayout } from '../game/layout';
import { applyShot, currentCueBall, newMatch, type MatchState } from '../game/match';
import { REQUIRED_CUSHIONS, evaluateShot, type ShotOutcome } from '../game/rules';
import {
  DEFAULT_PARAMS,
  MATCH_TABLE,
  simulate,
  strike,
  type PhysicsParams,
  type Shot,
  type SimulationResult,
  type Vec2,
  type WorldState,
} from '../physics';
import { BALL_COLORS, drawScene, viewportFor } from '../render/drawScene';
import { frameAt, trailUntil } from '../render/playback';
import { TableScene } from '../render/three/scene3d';
import { toMeters, toPixels } from '../render/viewport';
import { hapticImpact, hapticOnStrike } from './haptics';
import { HitIndicator } from './HitIndicator';
import { DrillGuide } from './DrillGuide';
import { useLang } from './i18n';
import type { GameMode } from './Menu';
import { HoldButton } from './HoldButton';
import { PhysicsPanel } from './PhysicsPanel';
import { fractionFromSpeed, stepPower } from './power';
import { PowerBar } from './PowerBar';
import { updateSettings, useSettings } from './settings';
import { playImpact, unlockAudio } from './sound';
import type { Spin } from './spin';
import { SpinPicker } from './SpinPicker';

/** Canvas'ın mantıksal boyutu (CSS pikseli); gerçek çözünürlük DPR ile çarpılır. */
const VIEW = { width: 1280, height: 700 } as const;
/** Istakanın topa doğru ilerleme animasyonu [s] (simülasyon zamanından önce) */
const STRIKE_TIME = 0.45;
const FINE_STEP = (0.1 * Math.PI) / 180;
/** Oynatma hızları; 1'den küçükler yavaş çekim */
const SPEEDS = [0.25, 0.5, 1, 2, 4] as const;
const SPEED_LABEL: Record<(typeof SPEEDS)[number], string> = {
  0.25: '¼×',
  0.5: '½×',
  1: '1×',
  2: '2×',
  4: '4×',
};
/** İleri/geri sarma adımı [s] */
const SEEK_STEP = 0.5;
/** Bir karede bundan uzun atlanırsa (sona atla, sarma) aradaki sesler çalınmaz [s] */
const MAX_SOUND_GAP = 0.25;
/**
 * Dokunmatik nişan: parmağın ıstaka topu etrafındaki teğet hareketi [px] açıya
 * çevrilir. Parmağın topa uzaklığından bağımsızdır. Yavaş sürükleme ince ayar,
 * hızlı sürükleme büyük dönüş yapar (fare imleci ivmesi gibi).
 */
const TOUCH_AIM_SLOW = (0.1 * Math.PI) / 180; // rad/px
const TOUCH_AIM_FAST = (0.7 * Math.PI) / 180; // rad/px
/** Bu teğet hızda [px/ms] ve üstünde tam hızlı kazanç */
const TOUCH_AIM_FAST_SPEED = 1.5;
/** Nişan çizgisi ilk banttan sonra yalnızca bu kadar uzar [m]: yönü belli eder, yolu ele vermez */
const AFTER_CUSHION_PREVIEW = 0.25;
/** Bu kadar pikselden az hareket "dokunuş" sayılır */
const TAP_SLOP = 8;
/** Fizik ayarları paneli yalnızca geliştirici modunda: adres sonuna ?dev eklenince */
const DEV = new URLSearchParams(window.location.search).has('dev');

interface Playback {
  readonly result: SimulationResult;
  /** Oynatma zamanı [s]; negatifken ıstaka vuruş animasyonu */
  readonly time: number;
  readonly playing: boolean;
  readonly power: number;
  /** Vuruşun falso noktası (ıstaka animasyonu için) */
  readonly spin: Spin;
  readonly direction: number;
  /** Vuruştan önceki top dizilimi (antrenmanda "Tekrar" için) */
  readonly start: WorldState;
  /** Vuruştan önceki maç durumu ve vuruşun sonucu */
  readonly before: MatchState;
  readonly outcome: ShotOutcome;
  /** Antrenman istatistiğine sayıldı mı (rehber demosu sayılmaz) */
  readonly recorded: boolean;
  /** Ses ve titreşim için çarpmalar */
  readonly impacts: readonly Impact[];
  /** Biten vuruş yeniden izleniyor (sonuç zaten sayıldı) */
  readonly replay: boolean;
}

/** Istaka ucunun topa uzaklığı: güç arttıkça daha geri çekilir [m] */
const cueGap = (power: number) => 0.012 + fractionFromSpeed(power) * 0.3;

/**
 * Vuruş animasyonu: zaman 0..1 → ıstakanın geri çekilme oranı (1 = nişandaki boşluk).
 * Önce biraz daha geri (geri salınım), sonra hızlanarak topa (gerçek vuruşta ıstaka
 * temas anında en hızlıdır).
 */
function strokeGap(k: number): number {
  const BACK = 0.3;
  const EXTRA = 0.25;
  if (k < BACK) {
    const u = k / BACK;
    return 1 + EXTRA * (1 - (1 - u) * (1 - u));
  }
  const u = (k - BACK) / (1 - BACK);
  return (1 + EXTRA) * (1 - u * u);
}

/** Görünüm düğmesi sırası: ıstaka arkası 3D → üstten 3D → 2D */
const NEXT_VIEW = { behind: 'top', top: '2d', '2d': 'behind' } as const;

/** Hata verirse null (ör. geçersiz vuruş) */
function safely<T>(f: () => T): T | null {
  try {
    return f();
  } catch {
    return null;
  }
}

/** İşaretçiyi canvas'a bağlar; desteklenmiyorsa (ör. sentetik olay) sessizce geçer */
function capture(e: PointerEvent<HTMLCanvasElement>) {
  try {
    e.currentTarget.setPointerCapture(e.pointerId);
  } catch {
    // yakalama olmadan da sürükleme canvas üstünde çalışır
  }
}

/** Taşı modunda parmakla top tutma mesafesi [m] */
const GRAB_REACH = 0.09;

/** Oyun ekranı. Antrenman: tek kişi, beyaz top, taşı/tekrar. 1v1: iki oyuncu sırayla. */
export function Game({ mode, onExit }: { mode: GameMode; onExit: () => void }) {
  const training = mode === 'training';
  const { t } = useLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** 3D sahne (görünüm 3D iken) */
  const sceneRef = useRef<TableScene | null>(null);
  /** En son durumla çizen fonksiyon (3D sahne kurulunca ve boyut değişince çağrılır) */
  const drawRef = useRef<() => void>(() => undefined);
  const aiming = useRef<{
    touch: boolean;
    x: number;
    y: number;
    /** Son işlenen parmak konumu (ekran px) ve zamanı [ms] */
    px: number;
    py: number;
    pt: number;
    moved: boolean;
  } | null>(null);
  const [world, setWorld] = useState<WorldState>(() => openingLayout());
  const [startMatch, setStartMatch] = useState<MatchState>(() => newMatch());
  const [direction, setDirection] = useState(0.15);
  const [power, setPower] = useState(2);
  const [spin, setSpin] = useState<Spin>({ side: 0, height: 0 });
  const [speed, setSpeed] = useState<number>(1);
  const [params, setParams] = useState<PhysicsParams>(DEFAULT_PARAMS);
  const [showPath, setShowPath] = useState(false);
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Antrenman: yapılan atışların sonuçları */
  const [shots, setShots] = useState<readonly ShotOutcome[]>([]);
  /** Antrenman: topları taşıma modu */
  const [moving, setMoving] = useState(false);
  const dragBall = useRef<number | null>(null);
  /** Antrenman: seçili rehber atışı ve rehber listesi */
  const [drillId, setDrillId] = useState<DrillId | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const settings = useSettings();
  const view = settings.view;
  const is3d = view !== '2d';
  /** Sesi çalınmış son oynatma zamanı */
  const heard = useRef(-Infinity);

  const busy = playback !== null && playback.time < playback.result.final.time;
  const shown = playback ? frameAt(playback.result, playback.time) : world;
  const resting = playback ? playback.result.final : world;
  /** Vuruşun sonucu sayıldı mı: toplar durdu ya da tekrar izleniyor */
  const settled = !busy || playback.replay;
  const match = playback
    ? !settled
      ? playback.before
      : applyShot(playback.before, playback.outcome)
    : startMatch;
  const CUE = training ? 0 : currentCueBall(match);
  const shotCue = training ? 0 : playback ? currentCueBall(playback.before) : CUE;
  const canShoot = !busy && !moving && (training || match.winner === null);

  const aim = useMemo(
    () =>
      busy
        ? null
        : predictAim(resting, CUE, direction, MATCH_TABLE, {
            afterCushionLength: AFTER_CUSHION_PREVIEW,
          }),
    [busy, resting, CUE, direction],
  );

  // Temas sonrası gerçek yön: güç ve falsoya göre (her iki modda; yalnızca ilk temasın hemen sonrası)
  const contact = useMemo(
    () =>
      aim?.hit
        ? safely(() =>
            predictContact(
              resting,
              CUE,
              { direction, speed: power, side: spin.side, height: spin.height },
              MATCH_TABLE,
              params,
            ),
          )
        : null,
    [aim, resting, CUE, direction, power, spin, params],
  );

  // Antrenman önizlemesi: falso ve sürtünme dahil gerçek fizikle ıstaka topunun yolu
  const path = useMemo(
    () => (showPath && !busy ? previewPath(resting, CUE, direction, power, spin, params) : null),
    [showPath, busy, resting, CUE, direction, power, spin, params],
  );

  // Oynatma döngüsü: gerçek zaman × hız kadar ilerler; fizik önceden hesaplandı.
  useEffect(() => {
    if (!playback?.playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPlayback((p) => {
        if (!p) return p;
        const end = p.result.final.time;
        // Vuruş animasyonu gerçek zamanda, top hareketi seçilen hızda oynar.
        const time = Math.min(p.time < 0 ? p.time + dt : p.time + dt * speed, end);
        return { ...p, time, playing: time < end };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [playback?.playing, speed]);

  // Ses ve titreşim: oynatma ilerledikçe aradaki çarpmalar. Sona atlama ya da
  // sarmada (büyük sıçrama) çalınmaz.
  useEffect(() => {
    if (!playback) return;
    const prev = heard.current;
    heard.current = playback.time;
    if (playback.time - prev > MAX_SOUND_GAP) return;
    for (const i of impactsBetween(playback.impacts, prev, playback.time)) {
      playImpact(i.kind, i.strength);
      hapticImpact(i.kind, i.strength);
    }
  }, [playback]);

  const trails = useMemo(
    () =>
      // İzler yalnızca toplar hareket ederken; durunca masa temizlenir.
      busy && playback.time > 0
        ? playback.result.final.balls.map((_, i) => trailUntil(playback.result, i, playback.time))
        : [],
    [playback, busy],
  );

  // 3D sahneyi kur / kaldır; canvas boyutu değişince yeniden boyutla
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!is3d || !canvas) return;
    let scene: TableScene;
    try {
      scene = new TableScene(canvas, MATCH_TABLE);
    } catch {
      // WebGL yoksa 2D'ye dön
      updateSettings({ view: '2d' });
      return;
    }
    sceneRef.current = scene;
    drawRef.current();
    const ro = new ResizeObserver(() => {
      scene.resize();
      drawRef.current();
    });
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, [is3d]);

  // Çizim: 2D canvas ya da 3D sahne. Her render'da en son durumla.
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const striking = playback && playback.time < 0;
    const cue = striking
      ? {
          ball: shotCue,
          direction: playback.direction,
          gap: cueGap(playback.power) * strokeGap(1 + playback.time / STRIKE_TIME),
          side: playback.spin.side,
          height: playback.spin.height,
        }
      : canShoot
        ? { ball: CUE, direction, gap: cueGap(power), side: spin.side, height: spin.height }
        : undefined;

    if (is3d) {
      const scene = sceneRef.current;
      if (!scene) return;
      const camBall = (striking ? playback.start : resting).balls[striking ? shotCue : CUE];
      // Nişanda ıstaka arkası; toplar hareket ederken bütün masa
      const mode = view === 'behind' && (canShoot || striking) ? 'behind' : 'top';
      scene.update({
        world: shown,
        aim,
        contact,
        path,
        trails,
        cue: cue ?? null,
        camera: {
          mode,
          ball: camBall?.position ?? { x: 0.71, y: 0.71 },
          direction: striking ? playback.direction : direction,
        },
      });
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== VIEW.width * dpr) {
      canvas.width = VIEW.width * dpr;
      canvas.height = VIEW.height * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene(ctx, VIEW, MATCH_TABLE, shown, {
      trails,
      ...(aim ? { aim } : {}),
      ...(contact ? { contact } : {}),
      ...(path ? { path } : {}),
      ...(cue ? { cue } : {}),
    });
  };
  useEffect(() => {
    drawRef.current = draw;
    draw();
  });

  /** Ekran noktasının masadaki yeri [m] */
  const pointOf = (e: PointerEvent<HTMLCanvasElement>): Vec2 | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    if (is3d) return sceneRef.current?.toTable(e.clientX, e.clientY) ?? null;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * VIEW.width;
    const py = ((e.clientY - rect.top) / rect.height) * VIEW.height;
    const [x, y] = toMeters(viewportFor(VIEW.width, VIEW.height, MATCH_TABLE), px, py);
    return { x, y };
  };

  /** Istaka topunun ekrandaki yeri (client px) */
  const cueScreen = (canvas: HTMLCanvasElement): { x: number; y: number } | null => {
    const ball = resting.balls[CUE];
    if (!ball) return null;
    if (is3d) return sceneRef.current?.toClient(ball.position) ?? null;
    const rect = canvas.getBoundingClientRect();
    const [px, py] = toPixels(
      viewportFor(VIEW.width, VIEW.height, MATCH_TABLE),
      ball.position.x,
      ball.position.y,
    );
    return {
      x: rect.left + (px / VIEW.width) * rect.width,
      y: rect.top + (py / VIEW.height) * rect.height,
    };
  };

  /** Ekran noktasının ıstaka topuna göre açısı [rad] */
  const angleTo = (e: PointerEvent<HTMLCanvasElement>): number | null => {
    const p = pointOf(e);
    const cue = resting.balls[CUE];
    if (!p || !cue) return null;
    return Math.atan2(p.y - cue.position.y, p.x - cue.position.x);
  };

  /** Taşı modu: dokunulan topu tut, sürükledikçe boş yere koy */
  const onDragStart = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = pointOf(e);
    if (!p) return;
    const i = ballAt(world, p, GRAB_REACH);
    dragBall.current = i;
    if (i !== null) capture(e);
  };
  const onDragMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const i = dragBall.current;
    const p = pointOf(e);
    if (i === null || !p) return;
    setWorld((w) => placeBall(w, i, p, MATCH_TABLE, params) ?? w);
  };

  /**
   * Fare: nişan imlecin olduğu yere döner. Dokunma: parmak ekranı kapatmasın diye
   * sürükleme göreli ve yavaştır (hassas nişan); kısa dokunuş doğrudan oraya nişan alır.
   */
  const onAimStart = (e: PointerEvent<HTMLCanvasElement>) => {
    if (moving) {
      onDragStart(e);
      return;
    }
    if (!canShoot) return;
    capture(e);
    const a = angleTo(e);
    aiming.current = {
      touch: e.pointerType === 'touch',
      x: e.clientX,
      y: e.clientY,
      px: e.clientX,
      py: e.clientY,
      pt: e.timeStamp,
      moved: false,
    };
    if (e.pointerType !== 'touch' && a !== null) setDirection(a);
  };
  const onAimMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (moving) {
      onDragMove(e);
      return;
    }
    const g = aiming.current;
    if (!g || !canShoot) return;
    const a = angleTo(e);
    if (a === null) return;
    if (!g.touch) {
      setDirection(a);
      return;
    }
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < TAP_SLOP) return;
    g.moved = true;
    const cue = cueScreen(e.currentTarget);
    const dx = e.clientX - g.px;
    const dy = e.clientY - g.py;
    const dt = Math.max(e.timeStamp - g.pt, 1);
    if (cue) {
      const rx = g.px - cue.x;
      const ry = g.py - cue.y;
      const r = Math.hypot(rx, ry);
      if (r > 1) {
        // Ekranda saat yönü (+) teğet hareket; masa koordinatında açı azalır (y yukarı).
        const tangent = (rx * dy - ry * dx) / r;
        const f = Math.min(Math.abs(tangent) / dt / TOUCH_AIM_FAST_SPEED, 1);
        const gain = TOUCH_AIM_SLOW + (TOUCH_AIM_FAST - TOUCH_AIM_SLOW) * f * f;
        setDirection((d) => d - tangent * gain);
      }
    }
    g.px = e.clientX;
    g.py = e.clientY;
    g.pt = e.timeStamp;
  };

  const onAimEnd = (e: PointerEvent<HTMLCanvasElement>) => {
    dragBall.current = null;
    const g = aiming.current;
    aiming.current = null;
    if (g?.touch && !g.moved && canShoot) {
      const a = angleTo(e);
      if (a !== null) setDirection(a);
    }
  };

  const turnLeft = useCallback(() => {
    setDirection((d) => d + FINE_STEP);
  }, []);
  const turnRight = useCallback(() => {
    setDirection((d) => d - FINE_STEP);
  }, []);

  /** Vuruşu hesaplayıp oynatır. `record`: antrenman istatistiğine sayılsın mı (demo sayılmaz). */
  const fire = useCallback(
    (shot: Shot, from: WorldState, record: boolean) => {
      const cue = from.balls[CUE];
      if (!cue) return;
      try {
        const balls = from.balls.map((b, i) =>
          i === CUE ? strike(cue.position, shot, params) : b,
        );
        const result = simulate({ time: 0, balls }, { frameEvery: 4, params });
        const outcome = evaluateShot(result.events, CUE);
        setError(null);
        setPlayback({
          result,
          time: -STRIKE_TIME,
          playing: true,
          power: shot.speed,
          spin: { side: shot.side, height: shot.height },
          direction: shot.direction,
          start: from,
          before: match,
          outcome,
          recorded: record,
          impacts: impactsOf(result, shot.speed),
          replay: false,
        });
        if (training && record) setShots((s) => [...s, outcome]);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    },
    [CUE, params, match, training],
  );

  const shoot = useCallback(() => {
    if (!canShoot) return;
    unlockAudio();
    hapticOnStrike();
    fire({ direction, speed: power, side: spin.side, height: spin.height }, resting, true);
  }, [canShoot, fire, direction, power, spin, resting]);

  /** Rehber atışını kurar: dizilim ve önerilen nişan, güç, falso */
  const setupDrill = (id: DrillId) => {
    const d = drillById(id);
    setWorld(drillWorld(d, params));
    setPlayback(null);
    setMoving(false);
    setDrillId(id);
    setGuideOpen(false);
    setDirection(d.shot.direction);
    setPower(d.shot.speed);
    setSpin({ side: d.shot.side, height: d.shot.height });
  };

  /** Rehber atışının önerilen vuruşunu gösterir (istatistiğe sayılmaz) */
  const demoDrill = () => {
    if (!drillId || busy) return;
    const d = drillById(drillId);
    unlockAudio();
    setupDrill(drillId);
    fire(d.shot, drillWorld(d, params), false);
  };

  const skip = () => {
    setPlayback((p) => (p ? { ...p, time: p.result.final.time, playing: false } : p));
  };

  /** Biten vuruşu baştan, ıstaka animasyonuyla yeniden oynatır */
  const replay = () => {
    unlockAudio();
    setPlayback((p) => (p ? { ...p, time: -STRIKE_TIME, playing: true, replay: true } : p));
  };

  /** Oynatmada belirli zamana sar; sona varınca oynatma biter */
  const seek = (time: number) => {
    setPlayback((p) => {
      if (!p) return p;
      const end = p.result.final.time;
      const t = Math.min(Math.max(time, 0), end);
      return { ...p, time: t, playing: p.playing && t < end };
    });
  };

  /** Baştan: açılış dizilimi; 1v1'de maç da sıfırlanır, antrenmanda istatistik */
  const reset = () => {
    setPlayback(null);
    setMoving(false);
    setWorld(openingLayout());
    setStartMatch(newMatch());
    setShots([]);
    setDrillId(null);
    setSpin({ side: 0, height: 0 });
  };

  /** Antrenman: son atıştan önceki dizilime dön (nişan, güç ve falso korunur) */
  const retry = () => {
    if (!playback) return;
    setWorld(playback.start);
    setPlayback(null);
  };

  /** Antrenman: taşıma modunu aç/kapat. Açılınca son durum sabitlenir. */
  const toggleMove = () => {
    if (busy) return;
    if (!moving && playback) {
      setWorld(playback.result.final);
      setPlayback(null);
    }
    setMoving((m) => !m);
  };

  // Klavye: ←/→ ince nişan (Shift ile 1°), ↑/↓ güç, Boşluk vur, Esc oynatmayı atla
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) return;
      // Odaktaki düğmede Boşluk, düğmenin kendisini tetikler.
      if (el?.tagName === 'BUTTON' && e.key === ' ') return;
      const step = e.shiftKey ? 10 * FINE_STEP : FINE_STEP;
      if (e.key === 'ArrowLeft') setDirection((d) => d + step);
      else if (e.key === 'ArrowRight') setDirection((d) => d - step);
      else if (e.key === 'ArrowUp') setPower((p) => stepPower(p, e.shiftKey ? 10 : 1));
      else if (e.key === 'ArrowDown') setPower((p) => stepPower(p, e.shiftKey ? -10 : -1));
      else if (e.key === ' ') shoot();
      else if (e.key === 'Escape') skip();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [shoot]);

  const summary = useMemo(() => {
    if (!playback || playback.time < 0) return null;
    const events = playback.result.events.filter((e) => e.time <= playback.time);
    const cushions = events.filter((e) => e.type === 'ballCushion' && e.ball === shotCue).length;
    const hits = events.filter(
      (e) => e.type === 'ballBall' && (e.a === shotCue || e.b === shotCue),
    ).length;
    const progress = t.progress(t.balls[shotCue] ?? '', cushions, hits);
    return busy ? progress : `${progress}. ${t.outcome(playback.outcome, REQUIRED_CUSHIONS)}`;
  }, [playback, busy, shotCue, t]);

  const status = moving
    ? t.game.statusMoveBalls
    : busy
      ? playback.replay
        ? playback.playing
          ? t.game.statusReplay
          : t.game.statusPaused
        : playback.playing
          ? t.game.statusMoving
          : t.game.statusPaused
      : !training && match.winner !== null
        ? t.wins(t.player(match.winner))
        : playback
          ? t.game.statusStopped
          : t.game.statusAim;
  const turn = training
    ? t.game.trainingTurn
    : match.winner !== null
      ? t.wins(t.player(match.winner))
      : t.turn(t.player(match.current), t.balls[CUE] ?? '');
  const scored = !busy && playback?.outcome.scored === true;
  const doneShots = !settled && playback.recorded ? shots.length - 1 : shots.length;
  const points = shots.slice(0, doneShots).filter((o) => o.scored).length;

  return (
    <main className="app">
      <header className="hud">
        <div className="brand">
          <button type="button" className="back" onClick={onExit} aria-label={t.game.backAria}>
            {t.game.back}
          </button>
          <span className="mode-name">{training ? t.game.trainingName : t.game.versusName}</span>
        </div>
        {training ? (
          <section className="scoreboard" data-testid="scoreboard">
            <div className="stat" data-testid="training-points">
              <span className="name">{t.game.points}</span>
              <strong className="points">{points}</strong>
            </div>
            <div className="stat" data-testid="training-shots">
              <span className="name">{t.game.shots}</span>
              <strong className="points">{doneShots}</strong>
            </div>
            <div className="stat">
              <span className="name">{t.game.success}</span>
              <strong className="points small">
                {doneShots > 0 ? `%${String(Math.round((points / doneShots) * 100))}` : '–'}
              </strong>
            </div>
          </section>
        ) : (
          <section className="scoreboard" data-testid="scoreboard">
            {match.players.map((p, i) => (
              <div
                key={p.name}
                className={i === match.current ? 'player active' : 'player'}
                data-testid={`score-${String(i)}`}
              >
                <span
                  className="chip"
                  style={{ background: BALL_COLORS[p.cueBall] }}
                  aria-hidden="true"
                />
                <span className="name">{t.player(i)}</span>
                <strong className="points">{match.scores[i]}</strong>
              </div>
            ))}
            <div className="meta">
              <span>
                {t.game.target} <b>{match.target}</b>
              </span>
              <span>
                {t.game.innings} <b>{match.innings}</b>
              </span>
              <span>
                {t.game.run} <b>{match.run}</b>
              </span>
            </div>
          </section>
        )}
        <div className="menu">
          <button
            type="button"
            className={settings.sound ? 'tool icon-only on' : 'tool icon-only'}
            data-testid="sound-toggle"
            aria-pressed={settings.sound}
            aria-label={settings.sound ? t.game.mute : t.game.unmute}
            title={settings.sound ? t.game.mute : t.game.unmute}
            onClick={() => {
              unlockAudio();
              updateSettings({ sound: !settings.sound });
            }}
          >
            {settings.sound ? '🔊' : '🔇'}
          </button>
          <button
            type="button"
            className="tool icon-only"
            data-testid="view-toggle"
            aria-label={t.game.viewAria}
            title={t.game.viewAria}
            onClick={() => {
              updateSettings({ view: NEXT_VIEW[view] });
            }}
          >
            {t.game.views[view]}
          </button>
          {training ? (
            <>
              <label className="toggle" title={t.game.pathTitle}>
                <input
                  type="checkbox"
                  data-testid="path-toggle"
                  checked={showPath}
                  onChange={(e) => {
                    setShowPath(e.target.checked);
                  }}
                />
                {t.game.path}
              </label>
              <button
                type="button"
                className={guideOpen || drillId ? 'tool on' : 'tool'}
                data-testid="guide-button"
                onClick={() => {
                  setGuideOpen(true);
                }}
                disabled={busy}
              >
                {t.guide.open}
              </button>
              <button type="button" className="tool" onClick={reset} disabled={busy}>
                {t.game.restart}
              </button>
              <button
                type="button"
                className="tool"
                onClick={retry}
                disabled={busy || !playback || moving}
              >
                {t.game.retry}
              </button>
              <button
                type="button"
                className={moving ? 'tool on' : 'tool'}
                onClick={toggleMove}
                disabled={busy}
                aria-pressed={moving}
              >
                {moving ? t.game.moveDone : t.game.move}
              </button>
            </>
          ) : (
            <button type="button" onClick={reset}>
              {t.game.newGame}
            </button>
          )}
        </div>
      </header>

      <div className="status-row">
        <p className="turn" data-testid="turn">
          {turn}
        </p>
        <p className={scored ? 'status good' : 'status'} data-testid="status" aria-live="polite">
          {status}
        </p>
        <p className="summary" data-testid="shot-summary">
          {summary ?? ' '}
        </p>
      </div>

      <div className="stage">
        <canvas
          key={is3d ? '3d' : '2d'}
          ref={canvasRef}
          data-testid="table-canvas"
          className={moving ? 'moving' : canShoot ? 'aiming' : undefined}
          style={{ aspectRatio: `${String(VIEW.width)} / ${String(VIEW.height)}` }}
          aria-label={t.game.canvasAria}
          onPointerDown={onAimStart}
          onPointerMove={onAimMove}
          onPointerUp={onAimEnd}
          onPointerCancel={() => {
            aiming.current = null;
          }}
        />
        {training && (
          <DrillGuide
            open={guideOpen}
            active={drillId ? drillById(drillId) : null}
            corner={drillId ? cardCorner(drillById(drillId).layout) : 'tl'}
            drills={DRILLS}
            busy={busy}
            onPick={setupDrill}
            onSetup={() => {
              if (drillId) setupDrill(drillId);
            }}
            onDemo={demoDrill}
            onClose={() => {
              setGuideOpen(false);
            }}
            onLeave={() => {
              setDrillId(null);
            }}
          />
        )}
        {busy && (
          <div className="scrub" data-testid="scrubber">
            <button
              type="button"
              aria-label={t.game.rewind}
              onClick={() => {
                seek(playback.time - SEEK_STEP);
              }}
            >
              ⏪
            </button>
            <input
              type="range"
              min={0}
              max={playback.result.final.time}
              step="any"
              value={Math.max(playback.time, 0)}
              aria-label={t.game.timeline}
              data-testid="timeline"
              onChange={(e) => {
                seek(Number(e.target.value));
              }}
            />
            <button
              type="button"
              aria-label={t.game.forward}
              onClick={() => {
                seek(Math.max(playback.time, 0) + SEEK_STEP);
              }}
            >
              ⏩
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>

      <section className="dock">
        <div className="dock-left">
          <SpinPicker value={spin} onChange={setSpin} disabled={!canShoot} />

          <HitIndicator hit={aim?.hit ?? null} cueBall={CUE} idle={!canShoot} />

          <div className="aim-fine">
            <span className="label">{t.game.fineAim}</span>
            <div className="row">
              <HoldButton label={t.game.turnLeft} disabled={!canShoot} onStep={turnLeft}>
                ◀
              </HoldButton>
              <span className="angle" data-testid="angle">
                {(((direction * 180) / Math.PI + 360) % 360).toFixed(1)}°
              </span>
              <HoldButton label={t.game.turnRight} disabled={!canShoot} onStep={turnRight}>
                ▶
              </HoldButton>
            </div>
          </div>
        </div>

        <div className="dock-right">
          <PowerBar value={power} onChange={setPower} disabled={!canShoot} />

          <div className="actions">
            {busy ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setPlayback((p) => (p ? { ...p, playing: !p.playing } : p));
                  }}
                >
                  {playback.playing ? t.game.pause : t.game.resume}
                </button>
                <button type="button" onClick={skip}>
                  {t.game.skip}
                </button>
                <div className="speeds" role="group" aria-label={t.game.speed}>
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={s === speed ? 'on' : undefined}
                      onClick={() => {
                        setSpeed(s);
                      }}
                    >
                      {SPEED_LABEL[s]}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                {playback && (
                  <button
                    type="button"
                    className="replay"
                    data-testid="replay"
                    onClick={replay}
                    disabled={moving}
                  >
                    {t.game.replay}
                  </button>
                )}
                <button type="button" className="shoot" onClick={shoot} disabled={!canShoot}>
                  {t.game.shoot}
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <p className="hint">{t.game.hint}</p>
      {DEV && <PhysicsPanel value={params} onChange={setParams} disabled={busy} />}
    </main>
  );
}

/** Istaka topunun, ikinci topa değene ya da 6 s dolana kadarki gerçek yolu. */
function previewPath(
  world: WorldState,
  cue: number,
  direction: number,
  power: number,
  spin: Spin,
  params: PhysicsParams,
): Vec2[] | null {
  const ball = world.balls[cue];
  if (!ball) return null;
  try {
    const shot = { direction, speed: power, side: spin.side, height: spin.height };
    const balls = world.balls.map((b, i) => (i === cue ? strike(ball.position, shot, params) : b));
    const result = simulate({ time: 0, balls }, { frameEvery: 4, params, maxTime: 6 });
    const touched = new Set<number>();
    let end = result.final.time;
    for (const e of result.events) {
      if (e.type !== 'ballBall' || (e.a !== cue && e.b !== cue)) continue;
      touched.add(e.a === cue ? e.b : e.a);
      if (touched.size === 2) {
        end = e.time;
        break;
      }
    }
    const pts: Vec2[] = [];
    for (const f of result.frames) {
      if (f.time > end) break;
      const p = f.balls[cue]?.position;
      if (p) pts.push(p);
    }
    const last = frameAt(result, end).balls[cue]?.position;
    if (last) pts.push(last);
    return pts;
  } catch {
    return null;
  }
}

/**
 * Rehber kartı masanın hangi köşesinde dursun: topların en uzak olduğu köşe,
 * böylece kart dizilimi örtmez.
 */
function cardCorner(layout: readonly Vec2[]): 'tl' | 'tr' | 'bl' | 'br' {
  const L = MATCH_TABLE.playingLength;
  const W = MATCH_TABLE.playingWidth;
  // Kartın kapladığı yaklaşık alanın merkezi (masanın ~%30'u x ~%55'i)
  const corners = {
    tl: { x: 0.15 * L, y: 0.72 * W },
    tr: { x: 0.85 * L, y: 0.72 * W },
    bl: { x: 0.15 * L, y: 0.28 * W },
    br: { x: 0.85 * L, y: 0.28 * W },
  } as const;
  let best: 'tl' | 'tr' | 'bl' | 'br' = 'tl';
  let bestD = -1;
  for (const k of ['tl', 'tr', 'bl', 'br'] as const) {
    const c = corners[k];
    const d = Math.min(...layout.map((p) => Math.hypot(p.x - c.x, p.y - c.y)));
    if (d > bestD) {
      bestD = d;
      best = k;
    }
  }
  return best;
}
