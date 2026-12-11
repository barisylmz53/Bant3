import { describe, expect, it } from 'vitest';
import { DICTS, detectLang, fullnessText } from './i18n';

describe('dil seçimi', () => {
  it('kayıtlı seçim cihaz dilinden önce gelir', () => {
    expect(detectLang('en', ['tr-TR'])).toBe('en');
    expect(detectLang('tr', ['en-US'])).toBe('tr');
  });

  it('kayıt yoksa ilk desteklenen cihaz dili seçilir', () => {
    expect(detectLang(null, ['en-GB', 'tr'])).toBe('en');
    expect(detectLang(null, ['de-DE', 'TR-tr'])).toBe('tr');
  });

  it('desteklenmeyen dil ya da bozuk kayıt: Türkçe', () => {
    expect(detectLang(null, ['de-DE', 'fr'])).toBe('tr');
    expect(detectLang('xx', [])).toBe('tr');
  });
});

describe('sözlükler', () => {
  /** İç içe nesnenin anahtar yolları (fonksiyon ve dizi uçlarıyla) */
  const keys = (o: object, prefix = ''): string[] =>
    Object.entries(o).flatMap(([k, v]) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? keys(v as object, `${prefix}${k}.`)
        : [`${prefix}${k}`],
    );

  it('Türkçe ve İngilizce aynı anahtarlara sahip, boş metin yok', () => {
    expect(keys(DICTS.en).sort()).toEqual(keys(DICTS.tr).sort());
    for (const d of Object.values(DICTS)) {
      const strings = JSON.stringify(d);
      expect(strings).not.toContain('""');
    }
  });

  it('parametreli metinler', () => {
    const o = {
      scored: true,
      ballsHit: [2, 1],
      cushionsBeforeSecond: 4,
      totalCushions: 5,
    } as const;
    expect(DICTS.tr.outcome(o, 3)).toBe('Sayı! (4 bant)');
    expect(DICTS.en.outcome(o, 3)).toBe('Point! (4 cushions)');
    expect(DICTS.en.turn(DICTS.en.player(1), DICTS.en.balls[1] ?? '')).toBe(
      'Turn: Player 2 (yellow)',
    );
    expect(fullnessText(DICTS.en, 'thin')).toBe('Thin');
    expect(fullnessText(DICTS.tr, '1/2')).toBe('1/2');
  });
});
