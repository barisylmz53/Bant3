# Bant3

3 bant karambol bilardosu için fizik tabanlı simülasyon ve yapay zekâ platformu.
Şu anki durum: **Faz 5** (ilk kalibrasyon) tamamlandı: fizik motoru, çarpışmalar, vuruş arayüzü ve iki oyunculu 3 bant oyunu. Ayrıntı: [docs/PROGRESS.md](docs/PROGRESS.md).

**Kullanım:** Fareyi masada gezdirerek nişan alın, gücü ve falso noktasını (sağdaki top) seçin, **Vur**'a basın.
Oyuncu 1 beyazla, Oyuncu 2 sarıyla oynar. Sayı için ıstaka topu iki topa da değmeli ve ikincisine
değmeden önce en az 3 banda çarpmalıdır. Sayıda aynı oyuncu devam eder, kaçırınca sıra geçer. Sayfanın altındaki **Fizik ayarları** ile
sürtünme ve bant esnekliğini değiştirip deneyebilirsiniz.

## Docker-first

Bilgisayarda yalnızca şunlar gerekir:

- Docker Desktop (WSL2 backend)
- WSL2
- Git

Node.js, npm, TypeScript, Vitest, ESLint, Playwright ve Chromium **yalnızca container içinde** çalışır.
Host'a `npm install` yapılmaz; `node_modules` Docker named volume içinde tutulur.

## Hızlı başlangıç

```sh
git clone https://github.com/barisylmz53/Bant3.git
cd Bant3
cp .env.example .env        # opsiyonel, varsayılanlar .env olmadan da çalışır
docker compose up -d        # ilk seferde imaj build edilir
```

Uygulama: **http://localhost:5173** (yalnızca `127.0.0.1` üzerinden erişilebilir).

> Windows notu: Repo `C:\` altındayken Windows dosya değişiklikleri container'a bildirilmez,
> bu yüzden varsayılan `DEV_WATCH_POLLING=true`'dur (masaüstünde doğrulandı; boşta ~%2 CPU).
> Repoyu WSL2 dosya sistemi içinde tutarsanız (ör. `\\wsl$\Ubuntu\home\<kullanıcı>\Bant3`)
> `.env` içinde `DEV_WATCH_POLLING=false` yapıp `docker compose up -d` ile yeniden başlatabilirsiniz.

## Komutlar

Tüm komutlar proje klasöründe, PowerShell veya WSL terminalinde çalışır.

| Amaç                                                  | Komut                                                     |
| ----------------------------------------------------- | --------------------------------------------------------- |
| Başlat (arka planda)                                  | `docker compose up -d`                                    |
| Durdur                                                | `docker compose stop`                                     |
| Durdur ve container'ı sil                             | `docker compose down`                                     |
| Logları izle                                          | `docker compose logs -f app`                              |
| Durum                                                 | `docker compose ps`                                       |
| Kaynak kullanımı                                      | `docker stats --no-stream`                                |
| Tüm kontroller (lint, format, typecheck, test, build) | `docker compose run --rm app npm run check`               |
| Yalnızca unit/integration testleri                    | `docker compose run --rm app npm test`                    |
| Testleri izleme modunda                               | `docker compose run --rm app npm run test:watch`          |
| Coverage                                              | `docker compose run --rm app npm run test:coverage`       |
| E2E testleri (Playwright)                             | `docker compose --profile e2e run --rm e2e`               |
| Production build                                      | `docker compose run --rm app npm run build`               |
| Kodu formatla                                         | `docker compose run --rm app npm run format`              |
| Paket ekle                                            | `docker compose run --rm app npm install <paket>@<sürüm>` |

Uygulama zaten çalışıyorsa `run --rm app` yerine `exec app` kullanılabilir (yeni container açılmaz):
`docker compose exec app npm run check`.

E2E container'ı yalnızca test süresince çalışır ve `--rm` ile otomatik silinir.
E2E raporu: `playwright-report/index.html`.

## Bağımlılıklar ve lock file

- Sürümler `package.json` içinde tam olarak sabitlidir, `package-lock.json` commit edilir.
- `package-lock.json` değiştiğinde (ör. `git pull` sonrası) container açılırken bağımlılıklar
  named volume içine otomatik yeniden kurulur (`scripts/docker-entrypoint.sh`).
- Playwright imaj sürümü (`compose.yaml`) ile `@playwright/test` sürümü aynı olmalıdır;
  E2E komutu bunu test öncesi kontrol eder.

## Telefondan denemek (geçici link)

Oyun telefonda yatay ekran için tasarlandı. Evdeki bilgisayarda production build'i
herkese açık, geçici bir adresle paylaşmak için (Cloudflare quick tunnel, hesap gerekmez):

```bash
docker compose --profile share up -d web tunnel
docker compose logs tunnel        # içinde https://<rastgele>.trycloudflare.com adresi
docker compose --profile share rm -sf web tunnel   # işin bitince linki kapat
```

- Adres **herkese açıktır** ve tahmin edilmesi zor olsa da gizli değildir. Tünel kapanınca adres ölür;
  her açılışta yeni bir adres gelir. Host'ta port açılmaz (ADR-0013).
- iPhone'da Safari ile açıp **Paylaş → Ana Ekrana Ekle** yapılırsa tarayıcı çubuğu olmadan tam ekran açılır.
- Kod değiştiyse `web` servisini yeniden başlatın (açılışta yeniden build eder).

## Sorun giderme

| Belirti                                 | Çözüm                                                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `port is already allocated`             | `.env` içinde `APP_PORT=5174` yapın, adres `http://localhost:5174` olur.                                                             |
| Değişiklikler tarayıcıya yansımıyor     | `.env` içinde `DEV_WATCH_POLLING=true` olduğundan emin olun, sonra `docker compose up -d`.                                           |
| `Cannot find module ...`                | `docker compose down`, `docker volume rm bant3_node_modules`, `docker compose up -d --build`. Yalnızca bu projenin volume'unu siler. |
| `EACCES: permission denied` (Linux/WSL) | Repo klasörünün sahibi uid 1000 olmalı: `sudo chown -R 1000:1000 .`                                                                  |
| Playwright sürüm uyuşmazlığı            | `compose.yaml` içindeki imaj etiketini `@playwright/test` sürümüyle eşitleyin.                                                       |
| Docker diski doluyor                    | `docker system df` ile bakın. Yalnızca bu projeyi temizlemek için: `docker compose down --volumes --rmi local`.                      |

Yalnızca bu projeye ait kaynaklar `bant3` Compose proje adıyla etiketlidir; başka projelerin
container, imaj veya volume'larını silen `docker system prune` gibi komutları kullanmayın.

## Dokümantasyon

- [AGENTS.md](AGENTS.md): AI coding agent çalışma kuralları
- [docs/PROJECT.md](docs/PROJECT.md): amaç ve kapsam
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): mimari ve katmanlar
- [docs/ROADMAP.md](docs/ROADMAP.md): fazlar
- [docs/PROGRESS.md](docs/PROGRESS.md): ilerleme ve son durum
- [docs/TESTING.md](docs/TESTING.md): test stratejisi
- [docs/PHYSICS.md](docs/PHYSICS.md): fizik modeli ve birimler
- [docs/DECISIONS.md](docs/DECISIONS.md): mimari karar kayıtları (ADR)
