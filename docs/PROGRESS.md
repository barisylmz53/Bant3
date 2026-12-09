# İlerleme

Son güncelleme: 2026-12-09

## Şu anki durum

**Faz 0 (altyapı) tamamlandı.** Fizik motoru henüz yok; uygulama boş bir masa çizer.

## Faz 0: yapılanlar

- Vite 8 + React 19 + TypeScript 6 (strict) iskeleti
- Katman klasörleri: `src/physics` (yalnızca masa ölçüleri verisi), `src/render`, `src/app`
- ESLint 10 (typescript-eslint strict type-checked, katman kuralları, `.only/.skip` yasağı), Prettier
- Vitest 5 (unit + integration), Playwright 1.65 (E2E, ayrı Compose profili)
- Dockerfile (`dev` hedefi), `compose.yaml`, `.dockerignore`, `.gitignore`, `.gitattributes`, `.env.example`
- `node_modules` named volume + lock file değişiminde otomatik `npm ci` (entrypoint)
- GitHub Actions iş akışı (`.github/workflows/ci.yml`), **henüz uzakta çalıştırılmadı**
- Dokümanlar: README, AGENTS, docs/*

## Faz 0: doğrulama

### Bulut geliştirme ortamında (Linux, Docker 29.9)

| Kontrol                                                | Sonuç                                                             |
| ------------------------------------------------------ | ----------------------------------------------------------------- |
| `npm run check` (lint, format, typecheck, test, build) | Geçti: 3 dosya, 7 test                                            |
| `--profile e2e run --rm e2e`                           | Geçti: 1 test; container test sonrası silindi                     |
| ESLint katman kuralları                                | Bilerek ihlal eden geçici dosyada 4 hata yakalandı, dosya silindi |
| Hot reload                                             | Dosya değişikliği dev server'a anında yansıdı                     |
| Lock file değişimi                                     | Hash farkında entrypoint `npm ci` çalıştırdı                      |
| Dev container boşta                                    | ~111 MiB RAM, ~%0 CPU                                             |

### Windows masaüstünde

Masaüstündeki doğrulama sonuçları aşağıya eklenecek.

## Bilinen sorunlar

- GitHub Actions iş akışı henüz GitHub'da çalıştırılmadı (push onay bekliyor).
- TypeScript 7 yerine 6.0.3 kullanılıyor: typescript-eslint 8.75 yalnızca `<6.1` destekliyor (ADR-0003).

## Sonraki adım

Faz 1: fizik çekirdeği, tek top hareketi (bkz. ROADMAP).
