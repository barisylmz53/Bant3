# İlerleme

Son güncelleme: 2026-12-09

## Şu anki durum

**Faz 14 (3D görünüm) tamamlandı.** Masa Three.js ile 3D: nişanda ıstaka arkası kamera, vuruşta
bütün masa. Üst ve 2D görünümler düğmeyle seçilir. Fizik değişmedi.

## Faz 14: yapılanlar

- `three@0.187.0`, `@types/three@0.187.0` (ADR-0017)
- `src/render/three/scene3d.ts`: masa, bantlar, çerçeve, elmaslar, gölgeli ışık; toplar yer değiştirmeden
  hesaplanan yuvarlanma dönüşüyle döner (üstlerinde iki nokta); ıstaka falso noktasına 6° eğimle;
  nişan, temas sonrası yol, izler ve antrenman yolu çuha üstünde şerit; hayalet top.
- `src/render/three/camera.ts`: ıstaka arkası ve eğik üst kamera, yumuşak geçiş; birim testli.
- Görünüm düğmesi (🎱 3D → 🔭 Üst → ▦ 2D), ayar localStorage'da. Varsayılan 3D. WebGL yoksa 2D.
- E2E: mevcut testler 2D'de (piksel okuyorlar); yeni 3D testi nişan, vuruş ve görünüm geçişini dener.
- Testler: 122 unit/integration, 15 Playwright E2E. Bulut Docker'da geçti (SwiftShader WebGL).
  Gerçek iPhone'da performans denenmedi.

## Faz 13: yapılanlar

- Sorun: açılışta nişanın gösterdiği ıstaka topu yönü (90° kuralı) gerçekte tutmuyordu. 90° kuralı yalnızca
  temasta dönmeyen (stop) top için doğru; uzaktan vurulan top temasa yuvarlanarak gelir ve ileri kıvrılır
  (yarım topta geometrik 84° yerine gerçekte ~40°). Fizik doğruydu, gösterge yanlıştı.
- `src/game/contact.ts`: ilk temasa kadar gerçek simülasyon (çarpışma anları tam bulunduğu için 20 ms adım,
  tahmin başına ~2 ms); temastan sonra ıstaka topunun 0,45 m'lik kıvrılan yolu ve hedef topun gerçek yönü
  (fırlatma dahil). Banda önce gidiyorsa geometrik nişan kalır.
- Istaka: geri çekilme güce göre en fazla 0,31 m; vuruş 0,45 s, önce biraz daha geri salınır, sonra hızlanarak
  topa gider.
- Testler: 119 unit/integration, 14 Playwright E2E. Bulut Docker'da geçti.

## Faz 12: yapılanlar

- Dokunmatik nişan: parmağın ıstaka topu etrafındaki teğet hareketi açıya çevrilir, topa uzaklıktan bağımsız.
  Yavaş sürükleme 0,1°/px (ince ayar), hızlı sürükleme 0,7°/px'e kadar (ivmeli). Kısa dokunuş yine doğrudan nişan.
- Güç: çubuk ile hız arası karesel (`src/app/power.ts`). %50 = 2,4 m/s (önce 4,25), %100 = 8 m/s. Varsayılan
  %45. Fizik parametreleri değişmedi; rehber atışlarının hızları aynı, yalnızca yüzdeleri değişti.
- Sonuç belli olunca otomatik hızlı oynatma denendi; kullanıcı fiziğin hissini bozduğunu söyledi, kaldırıldı
  (ADR-0016). Bekleme için Sona atla ve 2×/4× hız düğmeleri duruyor.
- Falso büyüteci: falso topuna dokunurken ekranın ortasında büyük top ve falso adı.
- Testler: 115 unit/integration, 14 Playwright E2E. Bulut Docker'da geçti. iPhone'da elle denenmedi.

## Faz 11: yapılanlar

- `src/game/impacts.ts`: simülasyon olaylarından çarpma listesi (ıstaka, top-top, bant) ve hıza göre şiddet
- `src/app/sound.ts`: WebAudio ile üretilen sesler, iOS ses kilidi ilk dokunuşta açılır
- `src/app/haptics.ts`: Vibration API; iOS'ta yalnızca VUR anında `switch` yolu (deneysel, ADR-0015)
- `src/app/settings.ts`: Ses ve Titreşim ayarı (menüde; ses oyunda da 🔊 ile), localStorage `bant3.settings`
- Tekrar izleme: "▶ Yeniden izle", ¼× ve ½× yavaş çekim, zaman çizelgesi, ±0,5 s sarma; antrenman ve 1v1
- Doğrulanmadı: seslerin kulağa nasıl geldiği ve iPhone'daki tık, gerçek cihazda denenmedi.
- Testler: 112 unit/integration, 12 Playwright E2E. Bulut Docker'da geçti.

## Faz 10: yapılanlar

- Antrenmanda "📖 Rehber": isimli 3 bant atışları seçilir, toplar dizilir, önerilen nişan, güç ve falso
  ayarlanır. "Göster" önerilen vuruşu oynatır (sayaçlara yazılmaz), "Dizilim" başa alır.
- `src/game/drills.ts`: Turnike, Efe kare, Brikol (kaynaklı) ve Ters falso (yaklaşık). Dizilimler fizik
  motorunda arama ile bulundu; `tests/integration/drills.test.ts` her birinin sayı olduğunu ve ilk temas
  ile bant sırasını doğrular.
- Havuz, örümcek, perde, viyana: güvenilir tarif bulunamadı; rehberde "eklenecek" notu var.
- Masa kartı topları kapatmayan köşeye yerleşir; açıklama ⓘ ile açılır.
- Testler: 107 unit/integration, 10 Playwright E2E. Bulut Docker'da geçti.

## Faz 9: yapılanlar

- `src/app/i18n.ts`: iki dilli sözlük (kütüphane yok; eksik çeviri TypeScript hatası verir), `detectLang`,
  `LangProvider` (localStorage `bant3.lang`, `<html lang>` güncellenir)
- Menü, oyun ekranı, göstergeler, sonuç metinleri çevrildi. Oyun katmanı metin üretmez: doluluk
  `fullnessClass` ile sınıf döner, metni arayüz seçer. Geliştirici fizik paneli yalnızca Türkçe.
- Playwright `locale: tr-TR`; dil değiştirme ve hatırlama E2E testi
- Testler: 101 unit/integration, 9 Playwright E2E. Bulut Docker'da geçti.

## Faz 8: yapılanlar

- Ana menü (`Menu.tsx`): mod kartları, "Nasıl oynanır?" penceresi; Online backend gerektirdiği için
  "Yakında" (ADR-0006/AGENTS: backend yok)
- Oyun ekranı `Game.tsx` (eski `App.tsx`), `App.tsx` ekranlar arası geçiş; her oyun temiz durumla başlar
- Antrenman: beyaz top, Sayı/Atış/Başarı sayacı, falso dahil yol önizlemesi (yalnızca antrenmanda),
  Baştan, Tekrar (son atıştan önceki dizilim; nişan, güç, falso korunur), Taşı (3 top da sürüklenir)
- `src/game/placement.ts`: masaya sıkıştırma, top seçme, çakışmasız yerleştirme. 5 unit test.
- Testler: 96 unit/integration, 8 Playwright E2E. Bulut Docker'da geçti.

## Faz 7: yapılanlar

- Telefon düzeni (yatay): solda falso topu, doluluk göstergesi ve ince nişan; ortada masa; sağda dikey güç
  çubuğu ve yuvarlak VUR. Dikey tutulunca "Telefonu yan çevir" uyarısı. Masaüstü düzeni korunur.
- Dokunmatik: göreli hassas nişan, kısa dokunuşla nişan, basılı tutunca tekrarlayan ince nişan, yeni
  `PowerBar` (dikey/yatay, sürükleme ve klavye), zoom/kaydırma/uzun basma kapalı, çentik (safe area) uyumu
- PWA: `manifest.webmanifest`, ikonlar, iOS tam ekran meta etiketleri
- `share` profili: production build + Cloudflare quick tunnel; host'ta port yok. Bulutta `web` sağlıklı
  başladı; tünel bulut ağından Cloudflare'e çıkamadı (beklenen), kullanıcının bilgisayarında denenecek.
- E2E: telefon görünümü (844×390, dokunmatik) ve dikey uyarı testleri; güç çubuğu artık klavyeyle ayarlanıyor
- iPhone geri bildirimi: nişan çizgisi ilk bantta kırılıp yalnızca 0,25 m devam eder (önceden ikinci
  banda kadar uzanıyordu); top izleri toplar durunca silinir.
- Testler: 91 unit/integration, 7 Playwright E2E. Bulut Docker'da geçti.
- Gerçek iPhone/Safari'de henüz denenmedi (Playwright yalnızca Chromium ile telefon görünümünü taklit eder).

## Faz 6: yapılanlar

- Geri bildirim: "fazla ayar var", "arayüz basit, ıstaka yok", "kırmızıya ne kadar çarpacağım görünmeli"
- `src/game/aim.ts`: geometrik nişan tahmini (hayalet top, doluluk, kesme açısı, vuruş tarafı, hedef topun
  ve ıstaka topunun temas sonrası yönü, 1 bant yansıması). 7 unit test.
- Render: ahşap bant ve elmaslar, ışıklı çuha, gölgeli/parlak toplar, ıstaka (`cueStick.ts`), DPR keskinliği
- Arayüz: skor kartları, alt kontrol paneli (falso topu, doluluk göstergesi, ince nişan, güç çubuğu, VUR),
  masaya basıp sürükleyerek nişan, klavye (←/→, ↑/↓, Boşluk, Esc), vuruş animasyonu, 1×/2×/4× oynatma
- "Antrenman yolu" seçeneği: falso dahil gerçek fizikle ıstaka topunun yolu (ikinci topa kadar)
- Fizik ayarları paneli yalnızca `http://localhost:5173/?dev` adresinde
- Hata düzeltmesi: falso noktası sınırdayken 2 basamağa yuvarlama onu 0,5R dışına itiyor, vuruş
  "en fazla 0.5R" hatasıyla reddediliyordu (Faz 3'ten beri). `clampSpin` + regresyon testi.
- Testler: 89 unit/integration, 5 Playwright E2E. Bulut Docker'da geçti.

## Faz 5: yapılanlar

- Bant çarpışmasında iki eksenli sürtünme (bant üst spini kırar); 4 m/s düz vuruş 2 banttan 4 banda çıktı
- Parametreler: pooltool karambol ön ayarı ve Alciatore/Kim ölçüm aralıkları (kaynaklar PHYSICS.md'de)
- `npm run calibrate`: düz vuruş yol/bant/süre tablosu ve açılış diziliminden sayı oranı
- Arayüz: "Fizik ayarları" paneli (7 parametre, Varsayılana dön)
- Golden dosyaları ve kural testlerindeki vuruşlar yeni modelle bilinçli güncellendi (ADR-0011)
- Testler: 80 unit/integration, 4 Playwright E2E. Bulut Docker'da geçti.

## Faz 4: yapılanlar

- `src/game/rules.ts`: `evaluateShot` (ıstaka topu iki obje topa değmeli, ikinciye değmeden önce ≥ 3 bant),
  `describeOutcome`
- `src/game/match.ts`: iki oyuncu (beyaz/sarı), sıra, seri, ıstaka sayısı, hedef (varsayılan 15), kazanan
- Arayüz: skor tablosu, sıra göstergesi, vuruş sonucu ("Sayı!" / "Sayı değil: ..."), Yeni oyun
- Testler: 78 unit/integration (kural senaryoları, maç durumu, gerçek simülasyonla 3 ve 5 bantlı sayı),
  3 Playwright E2E. Bulut Docker'da geçti.
- Kapsam dışı (şimdilik): faul kuralları (topa değmeden önce bant vb. karambolde faul değildir), donmuş
  toplar, açılış vuruşunda kırmızıya önce vurma zorunluluğu

## Faz 3: yapılanlar

- `src/game/layout.ts`: açılış dizilimi (beyaz, sarı, kırmızı)
- `src/render`: `drawScene` (masa, noktalar, toplar, nişan çizgisi, izler), `playback` (frame interpolasyonu),
  viewport'ta y çevirme ve `toMeters`
- `src/app`: fareyle nişan, güç kaydırıcısı, falso noktası seçici, Vur / Duraklat / Sona atla / Yeniden diz, hız seçimi,
  durum ve vuruş özeti (`beyaz: N bant, M top teması`)
- Testler: 62 unit/integration + 2 Playwright E2E (toplar çizilir; vuruş yapılır, toplar durur). Bulut Docker'da geçti.

## Faz 2: yapılanlar

- `roots.ts`: ≤ 4. derece polinomlar için deterministik kök bulma
- `collision.ts`: top-bant (bant yüksekliği, sürtünme, falso etkisi) ve top-top (restitüsyon, throw)
- `simulate.ts`: adım içi tam çarpışma anı, `ballCushion` / `ballBall` olayları, masa sınırları,
  başlangıç doğrulaması (`validateWorld`), `table: null` ile bantsız mod
- Testler: 55 test / 9 dosya. Momentum, enerji, 90° kuralı, throw, sağ falsonun bant etkisi,
  masadan çıkmama ve üst üste binmeme (property), dt bağımsızlığı, ayna simetrisi, 3 golden vuruş
- `npm run check` ve E2E geçti (bulut Docker ortamı). Windows masaüstünde ayrıca çalıştırılmadı.
- Performans: 3 toplu tipik vuruş ~50 ms (property testlerinden kaba ölçüm)

## Faz 1: yapılanlar

- `src/physics`: `vec`, `params`, `ball`, `motion` (kayma, yuvarlanma, spin sönümü, durma; kapalı form),
  `cue` (ıstaka vuruşu → başlangıç durumu), `simulate` (`step`, `simulate`, faz olayları)
- Testler: 19 unit (analitik çözümler, fast-check ile enerji, ayna simetrisi, adım bağımsızlığı),
  5 integration (headless simülasyon, determinizm, dt bağımsızlığı)
- `npm run check`: geçti, 5 dosya / 31 test (bulut Docker ortamı, 2026-12-09)
- Mutasyon kontrolü: kayma süresi katsayısı bozulunca 9 test başarısız oldu
- Dokümanlar: PHYSICS (denklemler, parametreler), ROADMAP, TESTING, DECISIONS (ADR-0008)
- Windows masaüstünde ayrıca çalıştırılmadı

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

Windows 11 Pro, Ryzen 5 5600 (12 thread), 16 GB RAM; Docker Desktop 29.10.1 (WSL2 backend,
Compose v5.8.1), Git 2.56.1. Repo `C:\ClaudeAI\Bant3`. Host'a Node/npm kurulmadı.

| Kontrol                                                | Sonuç                                                                             |
| ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `docker compose up -d --build`                         | İlk build ~33 sn; Vite 8.4.2 hazır                                                |
| Port eşlemesi                                          | Yalnızca `127.0.0.1:5173->5173/tcp`                                               |
| `curl http://127.0.0.1:5173`                           | `<title>Bant3</title>` döndü                                                      |
| Hot reload (`DEV_WATCH_POLLING=false`)                 | **Yansımadı**: `C:\` bind mount'unda dosya olayı container'a ulaşmıyor            |
| Hot reload (`DEV_WATCH_POLLING=true`)                  | Yansıdı (`hmr update /src/app/App.tsx`); varsayılan artık `true`                  |
| `npm run check` (lint, format, typecheck, test, build) | Geçti: 3 dosya, 7 test; toplam ~8 sn                                              |
| `--profile e2e run --rm e2e`                           | Geçti: 1 test (sürüm kontrolü 1.65.2 uyumlu); ~38 sn (imaj indirme dahil)         |
| E2E sonrası container                                  | Silindi; yalnızca `bant3-app-1` çalışıyor                                         |
| Dev container boşta (polling açık)                     | ~67 MiB / 1 GiB RAM, ~%2 CPU                                                      |
| Disk                                                   | `bant3-dev:local` 546 MB, Playwright imajı 3,65 GB, `node_modules` volume ~154 MB |

## Bilinen sorunlar

- Telefon düzeni gerçek iPhone Safari'de henüz denenmedi; dikey (portre) düzen yok, yalnızca uyarı.
- Geçici link herkese açıktır; hesapsız Cloudflare tünelinin çalışma garantisi yoktur.
- Fizik parametreleri literatürden; bu masa için ölçülmedi. Bant başına hız kaybı hâlâ yüksek olabilir.
- Windows'ta repo `C:\` altındayken hot reload polling ile çalışır (boşta ~%2 CPU). Repo WSL2
  dosya sistemine taşınırsa polling kapatılabilir.
- Playwright imajı 3,65 GB; yalnızca E2E için indirilir, `docker compose down --rmi all` ile değil
  `docker image rm mcr.microsoft.com/playwright:v1.65.2-noble` ile tek başına silinebilir.
- TypeScript 7 yerine 6.0.3 kullanılıyor: typescript-eslint 8.75 yalnızca `<6.1` destekliyor (ADR-0003).

## Sonraki adım

Kullanıcı geri bildirimi (arayüz, nişan yardımı); ardından ölçümle kalibrasyon veya yapay zekâ
özellikleri (bkz. ROADMAP).
