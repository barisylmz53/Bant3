# Test stratejisi

Tüm testler container içinde çalışır. Host'ta Node gerekmez.

## Komutlar

| Ne                                                       | Komut                                               |
| -------------------------------------------------------- | --------------------------------------------------- |
| Hepsi (lint, format, typecheck, unit/integration, build) | `docker compose run --rm app npm run check`         |
| Unit + integration                                       | `docker compose run --rm app npm test`              |
| Coverage                                                 | `docker compose run --rm app npm run test:coverage` |
| E2E                                                      | `docker compose --profile e2e run --rm e2e`         |

## Seviyeler

| Seviye                  | Araç                  | Konum                      | Kapsam                                                           |
| ----------------------- | --------------------- | -------------------------- | ---------------------------------------------------------------- |
| Unit                    | Vitest (node ortamı)  | `src/**/*.test.ts`         | Saf fonksiyonlar: vektör, hareket, çarpışma                      |
| Fizik yasası / property | Vitest + fast-check   | `src/physics/**/*.test.ts` | Momentum korunumu, enerji artmaz, simetri, toplar masadan çıkmaz |
| Determinizm             | Vitest                | `tests/integration`        | Aynı vuruş → bit-bit aynı sonuç                                  |
| Golden (regresyon)      | Vitest + JSON         | `tests/golden` (Faz 2)     | Referans vuruşların bitiş konumları ve olayları (toleranslı)     |
| Integration             | Vitest                | `tests/integration`        | Katmanlar birlikte, headless tam vuruş                           |
| E2E                     | Playwright (Chromium) | `tests/e2e`                | Uygulama açılır, masa çizilir; ileride vuruş ve skor             |

## E2E nasıl çalışır

- `e2e` servisi `mcr.microsoft.com/playwright:v<sürüm>-noble` imajını kullanır; sürüm
  `@playwright/test` ile aynı olmalıdır. `scripts/check-playwright-version.mjs` bunu test öncesi doğrular.
- E2E'de telefon görünümü (844×390, `isMobile`, `hasTouch`) Chromium ile taklit edilir; gerçek iOS Safari değildir.
- Playwright kendi web sunucusunu başlatır: `npm run build && npm run preview` (127.0.0.1:4173).
  Bu yüzden E2E, `app` container'ı çalışmıyorken de çalışır ve production build'i test eder.
- Canvas pikselleri yerine uygulamanın durum metinleri (`data-testid`) ve gerektiğinde tek piksel
  okumaları kontrol edilir. Görsel regresyon (screenshot) şimdilik yok.

## Kurallar

- Her yeni özellik testle gelir; her bug fix önce başarısız regression testiyle başlar.
- `.only`, `.skip`, `.todo` yasaktır (ESLint `no-restricted-properties`, Vitest `allowOnly: false`,
  Playwright `forbidOnly: true`).
- Başarısız test silinmez veya devre dışı bırakılmaz.

## Floating-point toleransları

- Kesin eşitlik yalnızca determinizm testlerinde (aynı ortamda aynı girdi) kullanılır.
- Diğer karşılaştırmalarda `toBeCloseTo(beklenen, basamak)` veya mutlak/göreli tolerans kullanılır.
- Toleranslar (Faz 1'de doğrulandı):

| Büyüklük                       | Tolerans    | Gerekçe                                            |
| ------------------------------ | ----------- | -------------------------------------------------- |
| Konum (analitik karşılaştırma) | 1e-9 m      | Kapalı form integrasyon, yalnızca yuvarlama hatası |
| Konum (golden, uzun vuruş)     | 1e-6 m      | Binlerce adımda biriken yuvarlama                  |
| Enerji/momentum korunumu       | göreli 1e-9 | Tek çarpışmada                                     |

## Mutasyon kontrolü

Testlerin gerçekten hata yakaladığı elle doğrulanır: Faz 1'de kayma süresi formülündeki 7 katsayısı
geçici olarak 6 yapıldığında 9 test başarısız oldu, değişiklik geri alındı.
Faz 2'de bant sürtünmesinin yönü ters çevrildiğinde 6 test (3 golden dahil) başarısız oldu.

## Golden dosyaları güncelleme

Model bilerek değiştiğinde: `docker compose run --rm app npx vitest run -u tests/integration/golden.test.ts`.
Farkı inceleyip gerekçeyi `DECISIONS.md`'ye yazın. CI'da (`CI=true`) eksik snapshot hata verir.
