import { createContext, useContext } from 'react';
import type { FullnessClass } from '../game/aim';
import type { ShotOutcome } from '../game/rules';

/**
 * Arayüz dilleri. Kütüphane yok: iki dil için düz sözlük yeterli. Yeni bir metin
 * eklerken iki dile birden eklenmezse TypeScript hata verir (Dict türü).
 */
export type Lang = 'tr' | 'en';
export const LANGS: readonly Lang[] = ['tr', 'en'];
export const STORAGE_KEY = 'bant3.lang';

const tr = {
  menu: {
    tagline: '3 bant karambol · gerçek fizik',
    modes: 'Oyun modları',
    trainingTitle: 'Antrenman',
    trainingSub: 'Topları istediğin yere koy, atışı tekrar dene',
    trainingTag: 'Tek kişilik',
    versusTitle: '1v1 Offline',
    versusSub: 'Aynı cihazda sırayla, 15 sayıya',
    versusTag: 'İki kişilik',
    onlineTitle: 'Online',
    onlineSub: 'Arkadaşınla ya da rakip bularak oyna',
    onlineTag: 'Yakında',
    howTo: 'Nasıl oynanır?',
    gotIt: 'Anladım',
    language: 'Dil',
    sound: 'Ses',
    vibration: 'Titreşim',
    on: 'Açık',
    off: 'Kapalı',
    vibrationIos:
      "iPhone'da web'den titreşim sınırlı: vuruşta hafif bir tık. Tam titreşim uygulama sürümünde.",
    vibrationNone: 'Bu cihaz ya da tarayıcı titreşimi desteklemiyor.',
    help: [
      [
        'Sayı:',
        'ıstaka topun diğer iki topa da değmeli ve ikinci topa değmeden önce en az 3 banda çarpmalı.',
      ],
      [
        'Nişan:',
        'masaya dokun ya da sürükle. Hayalet top nereye değeceğini, alttaki gösterge ne kadar dolu vuracağını söyler.',
      ],
      ['Falso:', 'soldaki topa dokun. Üst takip, alt geri, yanlar sağ/sol falso.'],
      ['Güç ve vuruş:', "sağdaki çubukla gücü ayarla, VUR'a bas."],
      ['Antrenman:', 'Taşı ile topları istediğin yere koy, Tekrar ile son atışı yeniden dene.'],
    ] as readonly (readonly [string, string])[],
  },
  game: {
    back: '‹ Menü',
    backAria: 'Ana menü',
    trainingName: 'Antrenman',
    versusName: '1v1 Offline',
    points: 'Sayı',
    shots: 'Atış',
    success: 'Başarı',
    path: 'Yol',
    pathTitle: 'Falso dahil gerçek yolu gösterir',
    restart: '⟲ Baştan',
    retry: '↺ Tekrar',
    move: '✥ Taşı',
    moveDone: '✥ Bitti',
    newGame: 'Yeni oyun',
    target: 'Hedef',
    innings: 'Istaka',
    run: 'Seri',
    statusMoveBalls: 'Topları sürükleyerek yerleştir',
    statusMoving: 'Toplar hareket ediyor',
    statusPaused: 'Duraklatıldı',
    statusStopped: 'Toplar durdu',
    statusAim: 'Nişan al ve vur',
    trainingTurn: 'Antrenman · beyaz top',
    fineAim: 'İnce nişan',
    turnLeft: 'Sola çevir',
    turnRight: 'Sağa çevir',
    power: 'Güç',
    powerAria: 'Vuruş gücü',
    shoot: 'Vur',
    pause: 'Duraklat',
    resume: 'Devam',
    skip: 'Sona atla',
    speed: 'Oynatma hızı',
    hint: 'Masaya basıp sürükleyerek nişan al · ←/→ ince ayar (Shift ile hızlı) · ↑/↓ güç · Boşluk vur',
    canvasAria: 'Bilardo masası: nişan almak için masaya dokunun veya sürükleyin',
    rotate: 'Telefonu yan çevir',
    replay: '▶ Yeniden izle',
    statusReplay: 'Yeniden izleniyor',
    rewind: 'Geri sar',
    forward: 'İleri sar',
    timeline: 'Oynatma zamanı',
    mute: 'Sesi kapat',
    viewAria: 'Görünümü değiştir',
    views: { behind: '🎱 3D', top: '🔭 Üst', '2d': '▦ 2D' },
    unmute: 'Sesi aç',
  },
  hit: {
    none: 'Topa gitmiyor',
    full: 'Tam dolu',
    thin: 'İnce',
    center: 'ortadan',
    left: 'soldan',
    right: 'sağdan',
  },
  spin: {
    aria: 'Falso noktası',
    follow: 'takip',
    draw: 'geri',
    right: 'sağ falso',
    left: 'sol falso',
    center: 'orta',
  },
  guide: {
    open: '📖 Rehber',
    title: 'Atış rehberi',
    intro:
      'Bir atış seç: toplar dizilir, önerilen nişan, güç ve falso ayarlanır. Göster ile önerilen vuruşu izle, sonra kendin dene.',
    show: 'Göster',
    setup: 'Dizilim',
    close: 'Kapat',
    leave: 'Rehberden çık',
    details: 'Açıklama',
    approx: 'yaklaşık',
    missing:
      'Havuz, örümcek, perde ve viyana için güvenilir bir tarif bulamadık; tarifi netleşince eklenecek.',
    recommended: (pct: number, spin: string) => `Önerilen: güç %${String(pct)}, falso: ${spin}`,
  },
  drills: {
    turnike: {
      name: 'Turnike',
      desc: 'Masayı dolaşan atış: uzun bant, kısa bant, karşı uzun bant.',
      how: 'Kırmızıya yarım topa yakın vur. Beyaz üst uzun banda, oradan sağ kısa banda, sonra alt uzun banda gidip sarıya gelir. Hafif sağ falso köşeyi dolaşmayı kolaylaştırır.',
    },
    efekare: {
      name: 'Efekare',
      desc: 'Beyaz iki uzun bant arasında gidip gelir: uzun, karşı uzun, yine ilk uzun bant.',
      how: 'Kırmızıya ince-orta vur. Beyaz masanın enini iki kez geçer. Falso, ikinci banttan dönüş açısını belirler.',
    },
    brikol: {
      name: 'Brikol',
      desc: 'Önce bant: beyaz hiçbir topa değmeden en az üç banda çarpar, sonra iki topu da toplar.',
      how: 'Toplar arasında doğrudan yol yoksa kullanılır. Beyazı doğrudan banda gönder; üç banttan sonra iki topa da değmeli.',
    },
    tersFalso: {
      name: 'Ters falso',
      desc: 'Beyaz önce kısa banda gider; ters falso dönüş açısını daraltır, sonra iki uzun banttan sarıya gelir.',
      how: 'Kırmızıya vur, beyaz kısa banda çarpsın. Ters falso (dönüş yönünün tersi) banttan çıkışı kısaltır; beyaz uzun bantlar arasında sarıya ulaşır.',
    },
  },
  balls: ['beyaz', 'sarı', 'kırmızı'] as readonly string[],
  player: (i: number) => `Oyuncu ${String(i + 1)}`,
  wins: (name: string) => `${name} kazandı!`,
  turn: (name: string, ball: string) => `Sıra: ${name} (${ball})`,
  progress: (ball: string, cushions: number, hits: number) =>
    `${ball}: ${String(cushions)} bant, ${String(hits)} top teması`,
  outcome: (o: ShotOutcome, required: number) =>
    o.scored
      ? `Sayı! (${String(o.cushionsBeforeSecond)} bant)`
      : o.ballsHit.length < 2
        ? `Sayı değil: ${String(o.ballsHit.length)} topa değdi, ${String(o.totalCushions)} bant`
        : `Sayı değil: ikinci topa ${String(o.cushionsBeforeSecond)} bantla değdi (en az ${String(required)})`,
};

export type Dict = typeof tr;

const en: Dict = {
  menu: {
    tagline: '3-cushion carom · real physics',
    modes: 'Game modes',
    trainingTitle: 'Practice',
    trainingSub: 'Place the balls anywhere, retry any shot',
    trainingTag: 'Solo',
    versusTitle: '1v1 Offline',
    versusSub: 'Take turns on one device, first to 15',
    versusTag: '2 players',
    onlineTitle: 'Online',
    onlineSub: 'Play with friends or find an opponent',
    onlineTag: 'Coming soon',
    howTo: 'How to play',
    gotIt: 'Got it',
    language: 'Language',
    sound: 'Sound',
    vibration: 'Vibration',
    on: 'On',
    off: 'Off',
    vibrationIos:
      'On iPhone the web only allows a light tap when you shoot. Full haptics come with the app version.',
    vibrationNone: 'This device or browser does not support vibration.',
    help: [
      [
        'Point:',
        'your cue ball must touch both other balls and hit at least 3 cushions before touching the second one.',
      ],
      [
        'Aim:',
        'tap or drag on the table. The ghost ball shows where you will make contact, the gauge shows how full the hit is.',
      ],
      ['Spin:', 'tap the ball on the left. Top is follow, bottom is draw, sides are english.'],
      ['Power and shot:', 'set the power with the bar on the right, then press SHOOT.'],
      ['Practice:', 'use Move to place the balls anywhere and Retry to replay your last shot.'],
    ],
  },
  game: {
    back: '‹ Menu',
    backAria: 'Main menu',
    trainingName: 'Practice',
    versusName: '1v1 Offline',
    points: 'Points',
    shots: 'Shots',
    success: 'Success',
    path: 'Path',
    pathTitle: 'Shows the real path including spin',
    restart: '⟲ Restart',
    retry: '↺ Retry',
    move: '✥ Move',
    moveDone: '✥ Done',
    newGame: 'New game',
    target: 'Target',
    innings: 'Inning',
    run: 'Run',
    statusMoveBalls: 'Drag the balls to place them',
    statusMoving: 'Balls are rolling',
    statusPaused: 'Paused',
    statusStopped: 'Balls stopped',
    statusAim: 'Aim and shoot',
    trainingTurn: 'Practice · white ball',
    fineAim: 'Fine aim',
    turnLeft: 'Turn left',
    turnRight: 'Turn right',
    power: 'Power',
    powerAria: 'Shot power',
    shoot: 'Shoot',
    pause: 'Pause',
    resume: 'Resume',
    skip: 'Skip',
    speed: 'Playback speed',
    hint: 'Press and drag on the table to aim · ←/→ fine aim (Shift for faster) · ↑/↓ power · Space to shoot',
    canvasAria: 'Billiard table: tap or drag on the table to aim',
    rotate: 'Rotate your phone',
    replay: '▶ Replay',
    statusReplay: 'Replaying',
    rewind: 'Rewind',
    forward: 'Fast forward',
    timeline: 'Playback time',
    mute: 'Mute',
    viewAria: 'Change view',
    views: { behind: '🎱 3D', top: '🔭 Top', '2d': '▦ 2D' },
    unmute: 'Unmute',
  },
  hit: {
    none: 'Misses all balls',
    full: 'Full ball',
    thin: 'Thin',
    center: 'center',
    left: 'left side',
    right: 'right side',
  },
  spin: {
    aria: 'Cue tip position',
    follow: 'follow',
    draw: 'draw',
    right: 'right english',
    left: 'left english',
    center: 'center',
  },
  guide: {
    open: '📖 Guide',
    title: 'Shot guide',
    intro:
      'Pick a shot: the balls are set up and the suggested aim, power and spin are applied. Press Show to watch it, then try it yourself.',
    show: 'Show',
    setup: 'Set up',
    close: 'Close',
    leave: 'Leave guide',
    details: 'Details',
    approx: 'approximate',
    missing:
      'We could not find a reliable description for havuz, örümcek, perde and viyana yet; they will be added once clarified.',
    recommended: (pct, spin) => `Suggested: power ${String(pct)}%, spin: ${spin}`,
  },
  drills: {
    turnike: {
      name: 'Around the table (Turnike)',
      desc: 'Goes around the table: long rail, short rail, opposite long rail.',
      how: 'Hit the red about half-ball. The cue ball goes to the top long rail, the right short rail, then the bottom long rail and on to the yellow. A little right spin helps it around the corner.',
    },
    efekare: {
      name: 'Double the rail (Efekare)',
      desc: 'The cue ball crosses between the long rails: long, opposite long, back to the first long rail.',
      how: 'Hit the red thin to medium. The cue ball crosses the table width twice. Spin sets the rebound angle off the second rail.',
    },
    brikol: {
      name: 'Bank shot (Brikol)',
      desc: 'Rail first: the cue ball hits at least three cushions before touching any ball, then both balls.',
      how: 'Use it when there is no direct path. Send the cue ball straight into the rail; after three cushions it must touch both balls.',
    },
    tersFalso: {
      name: 'Reverse english (Ters falso)',
      desc: 'The cue ball goes to the short rail first; reverse spin shortens the angle, then two long rails lead to the yellow.',
      how: 'Hit the red so the cue ball meets the short rail. Reverse english shortens the rebound; the cue ball reaches the yellow between the long rails.',
    },
  },
  balls: ['white', 'yellow', 'red'],
  player: (i) => `Player ${String(i + 1)}`,
  wins: (name) => `${name} wins!`,
  turn: (name, ball) => `Turn: ${name} (${ball})`,
  progress: (ball, cushions, hits) =>
    `${ball}: ${String(cushions)} cushions, ${String(hits)} ball contacts`,
  outcome: (o, required) =>
    o.scored
      ? `Point! (${String(o.cushionsBeforeSecond)} cushions)`
      : o.ballsHit.length < 2
        ? `No point: touched ${String(o.ballsHit.length)} ball(s), ${String(o.totalCushions)} cushions`
        : `No point: reached the second ball after ${String(o.cushionsBeforeSecond)} cushions (need ${String(required)})`,
};

export const DICTS: Readonly<Record<Lang, Dict>> = { tr, en };

/** Doluluk sınıfının ekrandaki adı */
export function fullnessText(t: Dict, c: FullnessClass): string {
  return c === 'full' ? t.hit.full : c === 'thin' ? t.hit.thin : c;
}

/**
 * Başlangıç dili: önce kayıtlı seçim, sonra cihaz dilleri sırasıyla,
 * hiçbiri desteklenmiyorsa Türkçe.
 */
export function detectLang(stored: string | null, deviceLanguages: readonly string[]): Lang {
  if (stored === 'tr' || stored === 'en') return stored;
  for (const l of deviceLanguages) {
    const base = l.toLowerCase().split('-')[0];
    if (base === 'tr' || base === 'en') return base;
  }
  return 'tr';
}

export interface LangState {
  readonly lang: Lang;
  readonly t: Dict;
  readonly setLang: (l: Lang) => void;
}

export const LangContext = createContext<LangState>({
  lang: 'tr',
  t: tr,
  setLang: () => undefined,
});

export function useLang(): LangState {
  return useContext(LangContext);
}
