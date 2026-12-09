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
