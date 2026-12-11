import * as THREE from 'three';
import type { AimPrediction } from '../../game/aim';
import type { ContactPrediction } from '../../game/contact';
import type { TableSpec, Vec2, WorldState } from '../../physics';
import { cameraPose, fromScene, toScene, type CameraMode } from './camera';

/**
 * 3D masa sahnesi (Three.js). Fizik durumunu yalnızca okur; fizik 2D düzlemde
 * çözülür, burada yükseklik görsel olarak eklenir. Toplar, yer değiştirmeden
 * hesaplanan yuvarlanma dönüşüyle döner (yalnızca görüntü).
 */

const BALL_COLORS = [0xf6f3ea, 0xf3c623, 0xd1262d] as const;
const CLOTH = 0x1f5fa0;
const CUSHION_COLOR = 0x1a5590;
const RAIL = 0x5a331b;
const CUSHION_WIDTH = 0.05;
const RAIL_WIDTH = 0.13;
const RAIL_HEIGHT = 0.05;
/** Istaka ucu topa bu açıyla hafif yukarıdan iner [rad] */
const CUE_ELEVATION = (6 * Math.PI) / 180;
const FOV = 48;

export interface CueOverlay {
  readonly ball: number;
  readonly direction: number;
  /** Uç ile top yüzeyi arasındaki boşluk [m] */
  readonly gap: number;
  /** Falso noktası: −1..1 (yan, yükseklik), R biriminde */
  readonly side: number;
  readonly height: number;
}

export interface Scene3DInput {
  readonly world: WorldState;
  readonly aim?: AimPrediction | null;
  readonly contact?: ContactPrediction | null;
  readonly path?: readonly Vec2[] | null;
  readonly trails?: readonly (readonly [number, number][])[];
  readonly cue?: CueOverlay | null;
  /** Kamera: hangi görünüm, hangi top ve nişan yönü */
  readonly camera: { readonly mode: CameraMode; readonly ball: Vec2; readonly direction: number };
}

export class TableScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 2, 0.02, 20);
  private readonly balls: THREE.Mesh[] = [];
  private readonly lastPos: (Vec2 | null)[] = [];
  private readonly overlay = new THREE.Group();
  private readonly cue: THREE.Group;
  private readonly R: number;
  private readonly lookAt = new THREE.Vector3();
  private wantPos = new THREE.Vector3();
  private wantTarget = new THREE.Vector3();
  private raf = 0;
  private lastFrame = 0;
  private placed = false;
  private readonly raycaster = new THREE.Raycaster();
  private readonly plane: THREE.Plane;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly table: TableSpec,
  ) {
    this.R = table.ballDiameter / 2;
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.R);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene.background = new THREE.Color(0x0b1016);

    this.buildLights();
    this.buildTable();
    for (let i = 0; i < 3; i++) this.balls.push(this.buildBall(i));
    this.cue = buildCue();
    this.scene.add(this.cue, this.overlay);
    this.resize();
  }

  /** Canvas'ın CSS boyutuna göre çözünürlük ve en-boy oranı */
  resize(): void {
    const w = this.canvas.clientWidth || 1280;
    const h = this.canvas.clientHeight || 700;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  update(input: Scene3DInput): void {
    this.placeBalls(input.world);
    this.placeCue(input.world, input.cue ?? null);
    this.buildOverlay(input);

    const pose = cameraPose(
      input.camera.mode,
      this.table,
      input.camera.ball,
      input.camera.direction,
      this.camera.aspect,
      FOV,
    );
    this.wantPos = new THREE.Vector3(...pose.position);
    this.wantTarget = new THREE.Vector3(...pose.target);
    if (!this.placed) {
      this.camera.position.copy(this.wantPos);
      this.lookAt.copy(this.wantTarget);
      this.placed = true;
    }
    this.animate();
  }

  /** Ekran noktasının masadaki yeri (top merkezi yüksekliğindeki düzlemde) */
  toTable(clientX: number, clientY: number): Vec2 | null {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.plane, hit)) return null;
    return fromScene(this.table, hit.x, hit.z);
  }

  /** Masadaki noktanın ekrandaki yeri (client px) */
  toClient(p: Vec2): { x: number; y: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    const v = new THREE.Vector3(...toScene(this.table, p, this.R)).project(this.camera);
    if (v.z > 1) return null;
    return {
      x: rect.left + ((v.x + 1) / 2) * rect.width,
      y: rect.top + ((1 - v.y) / 2) * rect.height,
    };
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.clearOverlay();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        (o.geometry as THREE.BufferGeometry).dispose();
        const m = o.material as THREE.Material | THREE.Material[];
        (Array.isArray(m) ? m : [m]).forEach((x) => {
          x.dispose();
        });
      }
    });
    this.renderer.dispose();
  }

  // Kamera yumuşak geçer; yakınsayınca döngü durur (boşta GPU harcamaz).
  private animate(): void {
    if (this.raf) return;
    this.lastFrame = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - this.lastFrame) / 1000, 0.1);
      this.lastFrame = now;
      const k = 1 - Math.exp(-dt * 9);
      this.camera.position.lerp(this.wantPos, k);
      this.lookAt.lerp(this.wantTarget, k);
      this.camera.lookAt(this.lookAt);
      this.renderer.render(this.scene, this.camera);
      const done =
        this.camera.position.distanceTo(this.wantPos) < 1e-4 &&
        this.lookAt.distanceTo(this.wantTarget) < 1e-4;
      this.raf = done ? 0 : requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private buildLights(): void {
    this.scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1208, 0.9));
    // Masa lambası: tepeden, hafif öne; gölgeler topların hemen altına düşer
    const lamp = new THREE.DirectionalLight(0xffffff, 2.2);
    lamp.position.set(0.4, 3, 0.8);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    const s = lamp.shadow.camera;
    s.left = -1.7;
    s.right = 1.7;
    s.top = 1.0;
    s.bottom = -1.0;
    s.near = 1;
    s.far = 5;
    lamp.shadow.bias = -0.0005;
    lamp.shadow.radius = 4;
    this.scene.add(lamp);
    const fill = new THREE.PointLight(0xfff2e0, 6, 6, 1.6);
    fill.position.set(-0.9, 1.4, -0.3);
    this.scene.add(fill);
  }

  private buildTable(): void {
    const L = this.table.playingLength;
    const W = this.table.playingWidth;
    const c = CUSHION_WIDTH;

    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(L + 2 * c, W + 2 * c),
      new THREE.MeshStandardMaterial({ color: CLOTH, roughness: 0.95 }),
    );
    cloth.rotation.x = -Math.PI / 2;
    cloth.receiveShadow = true;
    this.scene.add(cloth);

    // Bant lastikleri: burnu oyun alanının sınırında
    const cushionMat = new THREE.MeshStandardMaterial({ color: CUSHION_COLOR, roughness: 0.9 });
    const h = this.table.cushionHeight * 1.25;
    const long = new THREE.BoxGeometry(L + 2 * c, h, c);
    const short = new THREE.BoxGeometry(c, h, W);
    const add = (
      geo: THREE.BufferGeometry,
      x: number,
      z: number,
      mat: THREE.Material,
      y: number,
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
    };
    add(long, 0, -(W / 2 + c / 2), cushionMat, h / 2);
    add(long, 0, W / 2 + c / 2, cushionMat, h / 2);
    add(short, -(L / 2 + c / 2), 0, cushionMat, h / 2);
    add(short, L / 2 + c / 2, 0, cushionMat, h / 2);

    // Ahşap çerçeve
    const railMat = new THREE.MeshStandardMaterial({
      color: RAIL,
      roughness: 0.45,
      metalness: 0.05,
    });
    const outerL = L + 2 * c + 2 * RAIL_WIDTH;
    const railLong = new THREE.BoxGeometry(outerL, RAIL_HEIGHT, RAIL_WIDTH);
    const railShort = new THREE.BoxGeometry(RAIL_WIDTH, RAIL_HEIGHT, W + 2 * c);
    const ry = RAIL_HEIGHT / 2;
    add(railLong, 0, -(W / 2 + c + RAIL_WIDTH / 2), railMat, ry);
    add(railLong, 0, W / 2 + c + RAIL_WIDTH / 2, railMat, ry);
    add(railShort, -(L / 2 + c + RAIL_WIDTH / 2), 0, railMat, ry);
    add(railShort, L / 2 + c + RAIL_WIDTH / 2, 0, railMat, ry);

    // Masa gövdesi (çerçevenin altı)
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(outerL, 0.25, W + 2 * c + 2 * RAIL_WIDTH),
      new THREE.MeshStandardMaterial({ color: 0x2a170c, roughness: 0.7 }),
    );
    body.position.y = -0.126;
    this.scene.add(body);

    // Elmaslar: uzun bantta 1/8, kısa bantta 1/4 aralıkla
    const diamondGeo = new THREE.CircleGeometry(0.009, 4);
    const diamondMat = new THREE.MeshBasicMaterial({ color: 0xf1e9d6 });
    const mid = c + RAIL_WIDTH / 2;
    const dy = RAIL_HEIGHT + 0.0005;
    const diamond = (x: number, z: number) => {
      const d = new THREE.Mesh(diamondGeo, diamondMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(x, dy, z);
      this.scene.add(d);
    };
    for (let k = 1; k < 8; k++) {
      const x = -L / 2 + (L * k) / 8;
      diamond(x, -(W / 2 + mid));
      diamond(x, W / 2 + mid);
    }
    for (let k = 1; k < 4; k++) {
      const z = -W / 2 + (W * k) / 4;
      diamond(-(L / 2 + mid), z);
      diamond(L / 2 + mid, z);
    }

    // Açılış noktaları
    const spotMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
    });
    for (const f of [0.25, 0.5, 0.75]) {
      const s = new THREE.Mesh(new THREE.CircleGeometry(0.004, 12), spotMat);
      s.rotation.x = -Math.PI / 2;
      s.position.set(-L / 2 + L * f, 0.0006, 0);
      this.scene.add(s);
    }
  }

  private buildBall(i: number): THREE.Mesh {
    const mat = new THREE.MeshStandardMaterial({
      map: ballTexture(BALL_COLORS[i] ?? 0xffffff),
      roughness: 0.18,
      metalness: 0,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(this.R, 40, 28), mat);
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.lastPos.push(null);
    return mesh;
  }

  /** Toplar: konum ve yuvarlanma dönüşü (son konumdan bu yana yol / R) */
  private placeBalls(world: WorldState): void {
    world.balls.forEach((b, i) => {
      const mesh = this.balls[i];
      if (!mesh) return;
      const prev = this.lastPos[i];
      const [x, , z] = toScene(this.table, b.position, this.R);
      if (prev) {
        const dx = b.position.x - prev.x;
        const dz = -(b.position.y - prev.y);
        const d = Math.hypot(dx, dz);
        // Büyük sıçrama (yeni dizilim, sarma) dönüş sayılmaz
        if (d > 1e-6 && d < 0.3) {
          const axis = new THREE.Vector3(dz, 0, -dx).normalize();
          mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, d / this.R));
        }
      }
      mesh.position.set(x, this.R, z);
      this.lastPos[i] = b.position;
    });
  }

  private placeCue(world: WorldState, cue: CueOverlay | null): void {
    const ball = cue ? world.balls[cue.ball] : undefined;
    if (!cue || !ball) {
      this.cue.visible = false;
      return;
    }
    this.cue.visible = true;
    const R = this.R;
    const d = new THREE.Vector3(Math.cos(cue.direction), 0, -Math.sin(cue.direction));
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(d, up);
    const center = new THREE.Vector3(...toScene(this.table, ball.position, R));
    // Falso noktası top yüzeyinde: yan ve yükseklik R biriminde
    const a = cue.side * R;
    const b = cue.height * R;
    const depth = Math.sqrt(Math.max(R * R - a * a - b * b, 0));
    const back = d
      .clone()
      .multiplyScalar(-Math.cos(CUE_ELEVATION))
      .addScaledVector(up, Math.sin(CUE_ELEVATION));
    const tip = center
      .clone()
      .addScaledVector(d, -depth)
      .addScaledVector(right, a)
      .addScaledVector(up, b)
      .addScaledVector(back, cue.gap);
    this.cue.position.copy(tip);
    this.cue.quaternion.setFromUnitVectors(up, back.normalize());
  }

  private clearOverlay(): void {
    this.overlay.children.forEach((o) => {
      if (o instanceof THREE.Mesh) {
        (o.geometry as THREE.BufferGeometry).dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    this.overlay.clear();
  }

  private buildOverlay(input: Scene3DInput): void {
    this.clearOverlay();
    const y = 0.002;
    const line = (
      pts: readonly Vec2[],
      color: number,
      opacity: number,
      width: number,
      dash?: readonly [number, number],
    ) => {
      if (pts.length < 2) return;
      const geo = ribbon(
        pts.map((p) => toScene(this.table, p, y)),
        width,
        dash,
      );
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.overlay.add(new THREE.Mesh(geo, mat));
    };

    input.trails?.forEach((t, i) => {
      line(
        t.map(([x, yy]) => ({ x, y: yy })),
        BALL_COLORS[i] ?? 0xffffff,
        0.35,
        0.006,
      );
    });
    if (input.path) line(input.path, 0x78e6ff, 0.85, 0.007, [0.03, 0.03]);

    const aim = input.aim;
    if (!aim) return;
    line(aim.path, 0xffffff, 0.9, 0.007, [0.03, 0.025]);
    for (const c of aim.cushions) this.ring(c, 0.45 * this.R, 0xffffff, 0.7);
    const hit = aim.hit;
    const target = hit ? input.world.balls[hit.ball] : undefined;
    if (!hit || !target) return;

    const real = input.contact?.ball === hit.ball ? input.contact : null;
    const od = real?.objectDirection ?? hit.objectDirection;
    const len = 0.12 + 0.3 * hit.fullness;
    const t0 = target.position;
    line(
      [
        { x: t0.x + od.x * this.R, y: t0.y + od.y * this.R },
        { x: t0.x + od.x * len, y: t0.y + od.y * len },
      ],
      BALL_COLORS[hit.ball] ?? 0xffffff,
      0.95,
      0.012,
    );
    if (real && real.cuePath.length > 1) {
      line(real.cuePath, 0xffffff, 0.75, 0.006, [0.02, 0.018]);
    } else if (hit.cueDirection.x !== 0 || hit.cueDirection.y !== 0) {
      const cl = 0.08 + 0.25 * (1 - hit.fullness);
      line(
        [
          hit.ghost,
          { x: hit.ghost.x + hit.cueDirection.x * cl, y: hit.ghost.y + hit.cueDirection.y * cl },
        ],
        0xffffff,
        0.7,
        0.006,
        [0.02, 0.018],
      );
    }
    // Hayalet top: yarı saydam küre ve çuhada halka
    const ghost = new THREE.Mesh(
      new THREE.SphereGeometry(this.R, 24, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    ghost.position.set(...toScene(this.table, hit.ghost, this.R));
    this.overlay.add(ghost);
    this.ring(hit.ghost, this.R, 0xffffff, 0.9);
  }

  private ring(p: Vec2, r: number, color: number, opacity: number): void {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.78, r, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(...toScene(this.table, p, 0.0025));
    this.overlay.add(m);
  }
}

/** Kırık çizgiyi çuha üstünde düz bir şerit olarak üçgenler; isteğe bağlı kesik kesik. */
function ribbon(
  pts: readonly (readonly [number, number, number])[],
  width: number,
  dash?: readonly [number, number],
): THREE.BufferGeometry {
  const pos: number[] = [];
  const quad = (a: readonly [number, number, number], b: readonly [number, number, number]) => {
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const l = Math.hypot(dx, dz);
    if (l < 1e-9) return;
    const nx = (-dz / l) * (width / 2);
    const nz = (dx / l) * (width / 2);
    const y = a[1];
    pos.push(a[0] + nx, y, a[2] + nz, a[0] - nx, y, a[2] - nz, b[0] + nx, y, b[2] + nz);
    pos.push(b[0] + nx, y, b[2] + nz, a[0] - nx, y, a[2] - nz, b[0] - nx, y, b[2] - nz);
  };
  let start = 0; // segmentin çizgi başından uzaklığı (kesik deseni segmentler boyunca sürer)
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (!a || !b) continue;
    if (!dash) {
      quad(a, b);
      continue;
    }
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (l < 1e-9) continue;
    const period = dash[0] + dash[1];
    const at = (d: number): [number, number, number] => {
      const f = (d - start) / l;
      return [a[0] + (b[0] - a[0]) * f, a[1], a[2] + (b[2] - a[2]) * f];
    };
    // k. kesik [k·p, k·p + çizgi] aralığıdır; segmentle kesişenleri çiz (birikimli toplama yok)
    const end = start + l;
    for (let k = Math.floor(start / period); k * period < end; k++) {
      const d0 = Math.max(k * period, start);
      const d1 = Math.min(k * period + dash[0], end);
      if (d1 > d0) quad(at(d0), at(d1));
    }
    start = end;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return geo;
}

/** Top dokusu: düz renk ve dönüşü belli eden iki küçük nokta */
function ballTexture(color: number): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = color === 0xd1262d ? 'rgba(255,255,255,0.55)' : 'rgba(150,20,30,0.55)';
    for (const x of [64, 192]) {
      ctx.beginPath();
      ctx.ellipse(x, 64, 7, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Istaka: uç (mavi tebeşir), yüksük, akçaağaç gövde, koyu kabza. Yerel +Y uçtan kabzaya. */
function buildCue(): THREE.Group {
  const g = new THREE.Group();
  const part = (len: number, r0: number, r1: number, color: number, y: number) => {
    const geo = new THREE.CylinderGeometry(r1, r0, len, 20);
    geo.translate(0, len / 2 + y, 0);
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.05 }),
    );
    m.castShadow = true;
    g.add(m);
    return y + len;
  };
  let y = 0;
  y = part(0.01, 0.0062, 0.0062, 0x3a6ec9, y);
  y = part(0.022, 0.0063, 0.0064, 0xf3efe6, y);
  y = part(0.72, 0.0064, 0.0098, 0xe2c08d, y);
  y = part(0.03, 0.0098, 0.0102, 0x111111, y);
  part(0.66, 0.0102, 0.0145, 0x3b1d0e, y);
  return g;
}
