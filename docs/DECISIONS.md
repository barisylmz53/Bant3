# Mimari karar kayıtları (ADR)

Biçim: Tarih · Durum · Bağlam · Karar · Alternatifler · Sonuçlar.

## ADR-0001: Tek paket React + Vite, saf TS fizik motoru

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Bağlam:** Fizik motoru UI'dan bağımsız, headless ve deterministik olmalı.
- **Karar:** Tek npm paketi; `src/physics` saf TypeScript, ESLint ile katman sınırları.
- **Alternatifler:** Monorepo (Nx, Turborepo, workspaces): tek uygulama için gereksiz.
  Hazır fizik motorları (Matter.js, Planck.js, Rapier): falso ve bant modelini ifade edemez,
  determinizm ve kalibrasyon kontrolü zayıf.
- **Sonuçlar:** İleride Python/RL gerekirse motor Node'da toplu çalıştırılabilir veya port edilir.

## ADR-0002: Docker-first geliştirme

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Bağlam:** Host bilgisayara (Windows) mümkün olduğunca az yazılım kurulmalı.
- **Karar:** Host'ta yalnızca Docker Desktop, WSL2, Git. Tüm araçlar container içinde.
  `node_modules` named volume içinde; entrypoint lock file hash'i değişince `npm ci` çalıştırır.
  Port yalnızca `127.0.0.1`. Container'lar `cap_drop: ALL`, `no-new-privileges`, root olmayan
  kullanıcı, bellek/CPU sınırı ile çalışır.
- **Alternatifler:** Dev Containers (VS Code'a bağlı, kullanıcının IDE seçimini kısıtlar);
  host'ta Node (kurulum gerektirir).
- **Sonuçlar:** `npm` komutları `docker compose run --rm app ...` ile çalışır.

## ADR-0003: TypeScript 6.0.3

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Bağlam:** Son sürüm TypeScript 7.0.2, ancak typescript-eslint 8.75.0 `>=4.8.4 <6.1.0` destekliyor.
- **Karar:** TypeScript 6.0.3'e sabitle.
- **Alternatifler:** TS 7 + type-aware lint kurallarını kapatmak.
- **Sonuçlar:** typescript-eslint TS 7 desteği yayınlayınca yeni ADR ile geçilecek.

## ADR-0004: Node.js 24 LTS

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Karar:** `node:24.23.0-bookworm-slim`, digest ile sabit. Vite 8, Vitest 5, ESLint 10 Node 24'ü destekliyor.
- **Alternatifler:** Node 26 LTS (daha yeni; ekosistem uyumu daha az denenmiş).

## ADR-0005: E2E ayrı Compose profilinde, resmi Playwright imajıyla

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Karar:** `e2e` servisi `profiles: [e2e]`, yalnızca `run --rm` ile çalışır. İmaj sürümü
  `@playwright/test` ile aynı; script test öncesi kontrol eder. Playwright kendi preview sunucusunu başlatır.
- **Alternatifler:** Dev imajına Chromium kurmak (dev imajı ~500 MB büyür ve her zaman çalışır).

## ADR-0006: Production deployment ertelendi

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Karar:** nginx/production imajı ihtiyaç olana kadar eklenmez. `npm run build` statik `dist/` üretir.

## ADR-0007: Fixed timestep fizik

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Karar:** Varsayılan 1 ms sabit adım, adım içi analitik çarpışma zamanı.
- **Alternatifler:** Tam olay tabanlı (event-driven) simülasyon: daha kesin ve hızlı, RL için
  avantajlı; gerekirse Faz 5 sonrası yeniden değerlendirilecek.

## ADR-0008: Faz 1 hareket modeli: kapalı form fazlar

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Bağlam:** Fixed timestep istendi; Euler integrasyonu adım boyutuna bağlı hata biriktirir.
- **Karar:** Her hareket fazında ivme sabit olduğundan durum kapalı formda ilerletilir, faz geçişleri
  adım içinde analitik anda yapılır. Fixed timestep yalnızca örnekleme ve (Faz 2) çarpışma tespiti
  için kullanılır. Sonuç adım boyutundan bağımsızdır; bu bir test ile korunur.
- **Alternatifler:** Euler/Verlet sayısal integrasyon (basit ama dt'ye bağlı ve kayma→yuvarlanma
  geçişinde salınım yapar).
- **Sonuçlar:** Konvansiyon: `side` > 0 sağ falso ve ωz > 0 (yukarıdan saat yönünün tersi).

## ADR-0009: Faz 2 çarpışma tespiti ve modelleri

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Karar:** Adım içi çarpışma anı polinom kök bulma (türevle aralık ayırma + bisection) ile tam bulunur.
  Basit impuls modelleri: bant için yükseklikli temas noktası + Coulomb sürtünmesi, top-top için
  restitüsyon + throw. Golden testler `tests/golden/*.json` içinde, 9 basamağa yuvarlanmış.
- **Alternatifler:** Ayrık adımda örtüşme tespiti ve geri itme (dt'ye bağlı, enerji hatası);
  kapalı form dördüncü derece çözüm (Ferrari, sayısal kararsız); Mathavan bant modeli
  (daha gerçekçi ama sayısal integrasyon gerektirir, Faz 5'te değerlendirilecek).
- **Sonuçlar:** Model bilerek değişince golden dosyalar `npx vitest run -u` ile güncellenir ve burada gerekçelendirilir.

## ADR-0010: Önce hesapla, sonra oynat

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Bağlam:** Plan, render döngüsünde accumulator ile fiziği canlı adımlamaktı.
- **Karar:** Vuruş tıklanınca simülasyonun tamamı hesaplanır, render kayıtlı frame'leri oynatır.
- **Gerekçe:** Vuruş girdisi oynatma sırasında değişmez; tam sonuç bilindiği için duraklatma, hız ve
  sona atlama basittir, determinizm korunur. Hesap süresi (~50 ms) fark edilmez.
- **Alternatifler:** Canlı accumulator (ileride etkileşimli/çok uzun simülasyonda gerekebilir);
  Web Worker (hesap süresi büyürse).

## ADR-0011: Faz 5 kalibrasyonu: literatür değerleri ve iki eksenli bant sürtünmesi

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Bağlam:** Faz 4'te 4 m/s vuruşlar açılış diziliminden neredeyse hiç sayı üretmiyordu. Analiz: bant
  modeli yalnızca bant boyunca sürtünme uyguluyordu; top banttan dönünce üst spinini koruyor, ters yönde
  kayarak hızının ~%60'ını kaybediyordu.
- **Karar:** Bant sürtünmesi temas düzleminde iki eksenli yapıldı (üst spini kırar). Parametreler pooltool'un
  karambol ön ayarına çekildi (e_c 0,85, μ_c 0,15, μsp 0,0137, e_b 0,95, μ_b 0,05). Arayüze parametre paneli,
  `npm run calibrate` rapor komutu eklendi. Golden dosyaları ve kural testlerindeki vuruşlar bu yüzden güncellendi.
- **Alternatifler:** Mathavan/Han bant modeli (daha gerçekçi, sayısal integrasyon gerekir); ölçüm verisi
  olmadan parametreleri "oynanabilirlik" için zorlamak (gerçekçilik hedefine aykırı).
- **Sonuçlar:** 4 m/s düz vuruş 4 bant / 7,8 m (önce 2 bant / 5,6 m). Gerçek ölçümle doğrulama hâlâ gerekli.

## ADR-0012: Faz 6 nişan yardımı ve geliştirici modu

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Bağlam:** Kullanıcı geri bildirimi: oyuncu için fizik ayarları fazla; arayüzde ıstaka yok; hedef topa
  ne kadar dolu çarpılacağı görünmüyor.
- **Karar:** Nişan yardımı `src/game/aim.ts`'te saf geometri olarak hesaplanır (falsosuz düz çizgi, ayna
  yansıması, en fazla 1 bant). Doluluk = 1 − |e|/2R (önden görünüşte örtüşme oranı). Falso dahil gerçek yol
  isteğe bağlı "Antrenman yolu" ile fizik simülasyonundan çizilir. Fizik ayarları paneli yalnızca `?dev`
  adres parametresiyle görünür. Yeni kütüphane eklenmedi; çizim Canvas 2D, göstergeler SVG/CSS.
- **Alternatifler:** Varsayılan olarak tam fizik yolunu göstermek (3 bantta oyunu fazla kolaylaştırır);
  3D/WebGL (kullanıcı 2D istedi); hazır oyun arayüzü kütüphanesi (gereksiz bağımlılık).
- **Sonuçlar:** Görsel referans yalnızca mekanik için kullanıldı; görsel dil özgündür.

## ADR-0013: Geçici paylaşım linki (`share` profili, Cloudflare quick tunnel)

- **Tarih:** 2026-12-09 · **Durum:** Kabul (kullanıcı onayıyla)
- **Bağlam:** Kullanıcı oyunu evden uzaktayken iPhone'dan denemek istiyor. Kalıcı kural: portlar yalnızca
  `127.0.0.1`'e bağlanır.
- **Karar:** Ayrı `share` Compose profili: `web` (aynı dev imajı; açılışta `npm run build`, ardından
  `vite preview` container ağında 4173'te) ve `tunnel` (`cloudflare/cloudflared:2026.12.0`, sürüm ve digest
  sabit; `read_only`, `cap_drop: ALL`, `no-new-privileges`, 256 MB). Host'ta port açılmaz; tünel dışarı
  giden bağlantıyla `https://<rastgele>.trycloudflare.com` adresi verir. `vite.config.ts` preview için
  yalnızca `.trycloudflare.com` host başlığına izin verir. Dev sunucusu (HMR, kaynak dosyalar) paylaşılmaz.
- **Bu, 127.0.0.1 kuralına bilinçli bir istisnadır:** adres herkese açıktır (gizli değildir), yalnızca
  kullanıcı istediğinde çalıştırılır ve iş bitince `docker compose --profile share rm -sf web tunnel` ile
  kapatılır. Hesapsız tünelin çalışma garantisi yoktur.
- **Alternatifler:** Expo Go (React Native gerektirir, bu proje web); yerel ağ IP'si (evden uzakta çalışmaz);
  Vercel/Netlify gibi kalıcı barındırma (hesap ve production kararı gerekir, ADR-0006 hâlâ geçerli);
  ngrok (hesap ve token gerekir).

## ADR-0014: Telefon öncelikli arayüz, PWA, ileride Capacitor

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Bağlam:** Kullanıcı oyunun öncelikle telefondan oynanmasını, ileride App Store'a çıkmasını istiyor.
- **Karar:** Yatay telefon ekranı için ayrı düzen (CSS grid: solda falso/nişan, ortada masa, sağda dikey güç
  ve VUR); çentik için `viewport-fit=cover` ve `safe-area-inset`; zoom, kaydırma ve uzun basma menüsü kapalı;
  dikey tutulunca "yan çevir" uyarısı. Dokunmatik nişan göreli ve yavaştır (parmak açısının %35'i), kısa dokunuş
  doğrudan nişan alır; ince nişan düğmeleri basılı tutulunca tekrarlar. PWA manifesti ve ikonlar (`public/`);
  service worker şimdilik yok (önbellek sürüm sorunlarından kaçınmak için).
- **Capacitor hazırlığı:** Uygulama statik bir SPA olarak kalır (sunucu yok, yalnızca tarayıcı API'leri,
  göreli varlık yolları). Capacitor eklemek `dist/`'i saran yeni bir katmandır; şimdilik kurulmadı.
- **Alternatifler:** React Native/Expo'ya taşımak (Canvas ve tüm arayüz yeniden yazılır); dikey düzen
  (masa 2:1 olduğu için çok küçük kalır).

## ADR-0015: Sentezlenmiş sesler, titreşim stratejisi, hafif tekrar izleme

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Bağlam:** Kullanıcı ses, titreşim ve vuruşu tekrar izleme istedi. Simülasyon önceden ve deterministik
  hesaplanıyor.
- **Karar (ses):** Ses dosyası yok; ıstaka, top-top ve bant sesleri WebAudio ile anında üretilir (süzülmüş gürültü
  ve kısa ton). Lisans ve indirme sorunu yok. Şiddet, fizik olayından hemen önceki hıza göre
  (`src/game/impacts.ts`, saf ve test edilir). iOS ses kilidi ilk dokunuşta açılır. Ayar localStorage'da.
- **Karar (titreşim):** Vibration API (Android Chrome vb.) varsa çarpmalarda kısa titreşim. iOS Safari bu API'yi
  desteklemez (MDN, caniuse). iOS 18+ Safari'de dokunuş içinde gizli `switch` kutusuna tıklamak tek bir hafif tık
  verir; resmî değildir, yalnızca VUR anında kullanılır ve Apple kaldırabilir. Tam iPhone titreşimi Capacitor
  Haptics ile uygulama paketlenince (ADR-0014).
- **Karar (tekrar izleme):** Yeni veri saklanmaz; biten vuruşun simülasyonu yeniden oynatılır. Yavaş çekim
  (¼×, ½×), duraklatma, zaman çizelgesi ve ±0,5 s sarma. Tekrar, skoru ve istatistiği değiştirmez.
- **Alternatifler:** Kayıtlı ses dosyaları (lisans ve boyut); tekrar için video kaydı (gereksiz, ağır).

## ADR-0016: Karesel güç ölçeği; otomatik hızlı oynatma yok

- **Tarih:** 2026-12-09 · **Durum:** Kabul
- **Bağlam:** Telefonda %50 güç bile çok hızlı geldi; kaçan atışta topların durması uzun sürüyor.
- **Karar:** Güç çubuğu ile hız arası karesel eşleme (%50 = 2,4 m/s). Fizik parametrelerine dokunulmadı: sürtünme
  değerleri literatürden ve karambol masaları gerçekte hızlıdır.
- **Geri alınan:** Sonuç belli olunca oynatmayı 4× hızlandırma denendi. Kullanıcı topların hareketini gerçek dışı
  buldu ("fizik dinamiği bozulmuş"); kaldırıldı. Bekleme için Sona atla ve hız düğmeleri yeterli.
- **Alternatifler:** Yuvarlanma sürtünmesini artırmak (fiziği gerçek dışı yapar, rehber dizilimleri bozulur);
  yavaş topları erken durdurmak (son konumlar değişir, sonraki atışı etkiler).

## ADR-0017: 3D görünüm (Three.js), 2D seçenek olarak kalır

- **Tarih:** 2026-12-10 · **Durum:** Kabul
- **Bağlam:** Kullanıcı oyunun 3D olmasını istedi (önceden 2D istemişti, Faz 5).
- **Karar:** Fizik değişmez (2D düzlemde çözülür); yalnızca görüntü 3D. `three@0.187.0` ile
  `src/render/three/`: masa, bant, ahşap çerçeve, elmaslar, yuvarlanarak dönen toplar, gölgeler, ıstaka
  (falso noktasına, 6° eğimle), nişan çizgileri çuha üstünde şerit olarak. Kamera: nişanda ıstaka
  arkası, toplar hareket ederken bütün masayı gören eğik görünüm; "Üst" seçeneği hep eğik görünüm.
  Dokunmatik nişan aynı (ekranda teğet hareket); ekran ↔ masa dönüşümü ışın-düzlem kesişimiyle.
  2D görünüm ayarda kalır (WebGL yoksa otomatik). Paket ~830 kB (gzip ~230 kB).
- **Alternatifler:** react-three-fiber (ek bağımlılık ve soyutlama; tek sahne için gereksiz); Babylon.js
  (daha büyük); 2D'yi kaldırmak (E2E piksel testleri ve WebGL'siz cihazlar için gerekli).
