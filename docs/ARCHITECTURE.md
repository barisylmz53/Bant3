# Mimari

## Özet

Tek paket bir Vite + React uygulaması. Fizik motoru (`src/physics`) saf TypeScript'tir;
UI'dan, Canvas'tan ve tarayıcıdan tamamen bağımsızdır ve Node'da headless çalışır.

## Katmanlar

```text
app (React UI)  ──►  render (Canvas)  ──►  physics (saf TS)
      │                                      ▲
      └──────────►  game (3 bant kuralları) ─┘
headless kullanım (Vitest, Node scriptleri, ileride optimizer/RL) ──► physics
```

| Katman  | Klasör             | Sorumluluk                                         | Import edebilir  |
| ------- | ------------------ | -------------------------------------------------- | ---------------- |
| physics | `src/physics`      | Durum, hareket, çarpışma, olay üretimi             | Hiçbir katman    |
| game    | `src/game` (Faz 4) | 3 bant kuralları, sayı/faul, nişan yardımı (Faz 6) | physics          |
| render  | `src/render`       | Canvas çizimi, metre→piksel                        | physics (tipler) |
| app     | `src/app`          | React UI, girdi, oynatma                           | hepsi            |

Bağımlılık yönü `eslint.config.js` içinde `no-restricted-imports` ile zorlanır.
`src/physics` ayrıca `window`, `document`, `performance`, `Math.random`, `Date.now` kullanamaz.

## Fizik çekirdeği (planlanan, Faz 1-2)

- API: `step(state, params, dt) → state` ve `simulateShot(state, shot) → { frames, events }`.
- Durum: konum (x, y) [m], doğrusal hız [m/s], açısal hız (ωx, ωy, ωz) [rad/s], hareket fazı.
- Fixed timestep (varsayılan 1 ms); adım içinde çarpışma zamanı analitik bulunur ve adım bölünür.
- Aynı adım içindeki olaylar zamana, eşitlikte top indeksine göre sıralanır (determinizm).
- Ayrıntı: `PHYSICS.md`.

## Oynatma (Faz 3)

- "Vur" tıklanınca vuruşun tamamı headless `simulate()` ile hesaplanır (tipik 3 top vuruşu ~50 ms).
- `requestAnimationFrame` gerçek zamanı × hız (0,25×–4×) kadar oynatma saatini ilerletir;
  `frameAt` kayıtlı frame'ler arasında yalnızca konumu interpole eder.
- FPS veya oynatma hızı fizik sonucunu değiştirmez; duraklat, sona atla serbestçe yapılır.
- Ekranda y ekseni çevrilir (fizikte y yukarı), böylece yönler ve falso doğru görünür.

## Çalışma ortamı

| Bileşen        | Nerede                                                                  |
| -------------- | ----------------------------------------------------------------------- |
| Kaynak kod     | Yerel proje klasörü, container'a bind mount (`/app`)                    |
| `node_modules` | Named volume `bant3_node_modules`                                       |
| Dev server     | `app` servisi, Vite, `127.0.0.1:5173`                                   |
| E2E            | `e2e` servisi (profil `e2e`), Playwright imajı, yalnızca test sırasında |
| CI             | GitHub Actions, aynı `docker compose` komutları                         |

Dockerfile tek aşamalı bir `dev` hedefi içerir. Build context `.dockerignore` ile yalnızca
`package.json`, `package-lock.json`, `.npmrc` ve entrypoint script'iyle sınırlıdır; böylece kaynak
kod değişiklikleri imajı yeniden build ettirmez. Production hedefi (nginx) ihtiyaç olunca eklenecek.
