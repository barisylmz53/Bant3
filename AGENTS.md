# AGENTS.md: AI coding agent çalışma kuralları

Bu dosya, bu repoda çalışan her AI coding agent (Claude, Codex, Copilot, Cursor vb.) için
bağlayıcıdır. Yeni bir oturuma başlarken önce bu dosyayı, sonra `docs/PROGRESS.md` ve
`docs/ROADMAP.md` dosyalarını oku.

## 1. Docker-first (zorunlu)

- Host bilgisayarda yalnızca **Docker Desktop, WSL2 ve Git** bulunur. Bunların dışında
  hiçbir yazılım, runtime veya global npm paketi kurma.
- `npm`, `npx`, `node`, `tsc`, `vitest`, `eslint`, `playwright` komutlarını **host'ta
  çalıştırma**. Her zaman container içinde çalıştır:
  - `docker compose run --rm app <komut>` (uygulama çalışmıyorsa)
  - `docker compose exec app <komut>` (uygulama çalışıyorsa)
- Host'ta `node_modules` oluşturma. Bağımlılıklar `bant3_node_modules` named volume içindedir.
- Paket eklerken tam sürüm kullan: `docker compose run --rm app npm install <paket>@<sürüm>`.
  `package-lock.json` değişikliğini commit et.
- Port yalnızca `127.0.0.1`'e bağlanır. Tek istisna: `share` profili (geçici link, ADR-0013); host'ta
  port açmaz, yalnızca kullanıcı istediğinde ve onayıyla çalıştırılır, iş bitince kapatılır.
- Arayüz önce telefon (yatay, dokunmatik) için tasarlanır; masaüstü bozulmamalı. İleride App Store
  (Capacitor) hedefi var: sunucuya bağımlı özellik ekleme, yalnızca tarayıcı API'leri kullan (ADR-0014).
- Docker socket mount, `privileged`, `network_mode: host`
  veya ek capability ekleme.
- Yeni servis, container, imaj veya volume eklemeden önce gerekçesini `docs/DECISIONS.md`'ye yaz
  ve kullanıcıya sor.
- Başka projelere ait Docker kaynaklarına dokunma. `docker system prune`, `docker volume prune`,
  `docker image prune -a` gibi global temizlik komutlarını **çalıştırma**. Temizlik yalnızca
  `docker compose down --volumes --rmi local` ile bu proje kapsamında yapılır.
- E2E container'ı yalnızca test sırasında `--rm` ile çalıştırılır.

## 2. Mimari kurallar

- Tek paket: React + TypeScript (strict) + Vite. Backend, veritabanı, Python, Kubernetes
  veya ek framework ancak kullanıcı onayı ve ADR ile eklenir.
- Katman bağımlılık yönü: `app → render → game → physics`. Ters yönde import yasaktır
  (ESLint ile zorlanır).
- `src/physics`:
  - DOM, React, Canvas, `window`, `document`, `performance` kullanamaz.
  - `Math.random` ve `Date.now` kullanamaz (determinizm).
  - Yalnızca SI birimleri (m, s, kg, rad). Piksel dönüşümü yalnızca `src/render`'da.
  - Fixed timestep. Aynı girdi, aynı ortamda bit-bit aynı çıktıyı üretmelidir.
  - Headless (Node) çalışabilmeli ve test edilebilmelidir.
- Önemli mimari değişikliklerin gerekçesini `docs/DECISIONS.md`'ye ADR olarak ekle.
- Overengineering yapma: ihtiyaç olmayan soyutlama, kütüphane veya servis ekleme.

## 3. Çalışma akışı

1. Mevcut durumu oku (`docs/PROGRESS.md`, `git status`, ilgili kod).
2. Göreve başlamadan önce kısa bir uygulama planı yaz.
3. Küçük, bağımsız, test edilebilir adımlarla ilerle. Çalışan özellikleri bozma.
4. Her görev sonunda şu komut **yeşil** olmalı:
   `docker compose run --rm app npm run check`
   UI'ı etkileyen değişikliklerde ayrıca: `docker compose --profile e2e run --rm e2e`
5. `docs/PROGRESS.md`'yi güncelle: ne değişti, hangi komutlar çalıştı, sonuçları, bilinen sorunlar.
6. Kullanıcıya rapor ver: değişiklikler, test sonuçları (gerçek çıktı), bilinen sorunlar.

## 4. Test kuralları

- Her yeni özellik için test yaz. Her bug fix için önce hatayı gösteren regression test yaz.
- Başarısız testi silme, `.skip`/`.only`/`.todo` ile devre dışı bırakma, toleransı gizlice
  gevşetme. (ESLint ve Vitest `allowOnly: false` bunu engeller.)
- Fizik karşılaştırmalarında floating-point toleransı kullan (`toBeCloseTo` veya ortak yardımcı);
  toleransın gerekçesini `docs/TESTING.md`'ye yaz.
- Çalıştırmadığın bir testin geçtiğini veya test etmediğin bir özelliğin çalıştığını iddia etme.

## 5. Güvenlik ve git

- API key, parola veya secret'ı repoya koyma. `.env` git dışındadır; yalnızca `.env.example`
  commit edilir. `VITE_` önekli değişkenler tarayıcıya gömülür, secret içeremez.
- Kullanıcının açık onayı olmadan **remote repository'ye push yapma**.
- Yıkıcı komutlardan (`git reset --hard`, `git push --force`, dosya/volume silme) önce onay al.
- Kullanıcının bilgisayarında yazılım kaldırma veya sistem ayarı değiştirme.

## 6. Hızlı referans

| İş             | Komut                                          |
| -------------- | ---------------------------------------------- |
| Başlat         | `docker compose up -d` → http://localhost:5173 |
| Tüm kontroller | `docker compose run --rm app npm run check`    |
| E2E            | `docker compose --profile e2e run --rm e2e`    |
| Loglar         | `docker compose logs -f app`                   |
| Durdur         | `docker compose down`                          |
