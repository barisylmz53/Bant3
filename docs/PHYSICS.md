# Fizik modeli

Durum: **Faz 5** tamam: literatür değerleriyle kalibrasyon ve iki eksenli bant sürtünmesi. Ölçümle (video) kalibrasyon henüz yapılmadı.

## Birimler

Fizik katmanında yalnızca SI birimleri kullanılır:

| Büyüklük   | Birim |
| ---------- | ----- |
| Uzunluk    | m     |
| Zaman      | s     |
| Kütle      | kg    |
| Hız        | m/s   |
| Açısal hız | rad/s |
| Açı        | rad   |

Piksel dönüşümü yalnızca `src/render/viewport.ts` içindedir.

## Masa ve toplar (`src/physics/table.ts`)

| Parametre            | Değer   | Not                              |
| -------------------- | ------- | -------------------------------- |
| Oyun alanı uzunluğu  | 2,84 m  | Maç masası, bant burunları arası |
| Oyun alanı genişliği | 1,42 m  |                                  |
| Top çapı             | 61,5 mm |                                  |

## Koordinatlar ve işaretler

- Masa düzlemi x-y, z yukarı. Açı +x ekseninden saat yönünün tersine (radyan).
- Top durumu: konum r (2D), hız v (2D), açısal hız ω = (ωx, ωy, ωz). Sağ el kuralı:
  ωz > 0 yukarıdan bakınca saat yönünün tersi.
- Temas noktası hızı: u = v + ω × (−R ẑ) = (vx − R ωy, vy + R ωx).

## Parametreler (`src/physics/params.ts`)

| Sembol | Ad                 | Varsayılan | Not                            |
| ------ | ------------------ | ---------- | ------------------------------ |
| m      | Top kütlesi        | 0,21 kg    | Karambol topu 205–220 g        |
| R      | Yarıçap            | 0,03075 m  | 61,5 mm çap                    |
| g      | Yerçekimi          | 9,81 m/s²  |                                |
| μs     | Kayma sürtünmesi   | 0,2        | Literatürde tipik 0,15–0,25    |
| μr     | Yuvarlanma direnci | 0,01       | Çuhaya bağlı, kalibre edilecek |
| μsp    | Dikey spin sönümü  | 0,01       | Yaklaşık, kalibre edilecek     |
| I      | Atalet momenti     | (2/5) m R² | Dolu küre                      |

Değerler literatürden alınmıştır, bu masa ve çuha için ölçülmemiştir. Arayüzdeki "Fizik ayarları" paneli ile
oyun sırasında değiştirilebilir; `npm run calibrate` sayısal etkiyi raporlar.

## Hareket fazları

Her fazda ivme sabittir; durum kapalı formda ilerletilir (`src/physics/motion.ts`).
Sonuç adım boyutundan bağımsızdır, yalnızca yuvarlama hatası vardır.

**Kayma** (|u| > 0). Sürtünme kuvveti temas noktası hızına zıt: F = −μs m g û.

```latex
\dot{\mathbf v} = -\mu_s g\,\hat{\mathbf u}, \qquad
\dot\omega_x = -\frac{5\mu_s g}{2R}\hat u_y, \qquad
\dot\omega_y = \frac{5\mu_s g}{2R}\hat u_x, \qquad
\dot{\mathbf u} = -\frac{7}{2}\mu_s g\,\hat{\mathbf u}
```

û sabit kalır, |u| doğrusal azalır. Kayma süresi τs = 2|u₀| / (7 μs g). Sonunda ω, yuvarlanma
koşuluna (u = 0) tam oturtulur.

**Yuvarlanma** (u = 0, |v| > 0). v̇ = −μr g v̂, ω = (−vy/R, vx/R, ωz). Süre τr = |v₀| / (μr g),
alınan yol |v₀|² / (2 μr g).

**Dikey spin** her fazda bağımsız sönümlenir: |ωz| azalma hızı 5 μsp g / (2R). v = 0 iken top yerinde döner
(spinning), ωz de sıfırlanınca durur (stationary).

## Istaka vuruşu (`src/physics/cue.ts`)

Istaka yatay; darbe J = m V ıstaka ekseni boyunca, merkezden (a R, b R) uzaklıkta uygulanır.
a = `side` (+ sağ), b = `height` (+ üst). ω = (r × J) / I:

```latex
\boldsymbol\omega_{xy} = \frac{5V b}{2R}\,(\hat z \times \hat d), \qquad \omega_z = \frac{5V a}{2R}
```

- Sağ falso (a > 0) ωz > 0 üretir; bant çarpışmasında top vuranın sağına açılır (test edildi).
- b = 2/5 doğal yuvarlanmadır (kayma yok). Kayma sonunda hız 5/7 · V · (1 + b) olur;
  b ≥ −0,5 için tek top geri dönmez.
- √(a² + b²) ≤ 0,5 sınırı (miscue). Masse, squirt ve ıstaka eğimi Faz 5'te.

## Çarpışma tespiti (`src/physics/simulate.ts`, `roots.ts`)

- Bir adım, fazların değişmediği parçalara bölünür; her parçada her topun ivmesi sabittir.
- Top-bant: banda kalan mesafe t'nin 2. derece polinomu. Top-top: |Δr(t)|² − (2R)², 4. derece polinom.
- İlk "yaklaşan" kök (f iner, f' < 0) türev kökleriyle ayrılan monoton aralıklarda sabit adımlı
  ikiye bölme (bisection) ile bulunur; dönen an temastan hemen öncesidir (f ≥ 0).
- Adım o ana kadar ilerletilir, çarpışma çözülür, adımın kalanına devam edilir. Eşitlikte önce bantlar,
  sonra top çiftleri indeks sırasıyla. Sonuç dt'den bağımsızdır (testle korunur).
- Masa sınırı: top merkezi [R, L − R] × [R, W − R]. Köşe/cep yok (karambol).

## Top-bant çarpışması (`resolveCushion`)

Temas noktası merkezin h − R üstünde: r_c = R (cos θ k̂ + sin θ ẑ), sin θ = (h − R)/R. k̂ bandın dış normali.

- Normal: J_n = (1 + e_c) m (v · k̂), yatay ve merkezden geçer (tork yok); v · k̂ → −e_c (v · k̂).
- Sürtünme temas düzleminde iki eksende: bant boyunca s ve bant yüzeyinde yukarı t = −sin θ k̂ + cos θ ẑ.
  Her eksende impuls o eksendeki kaymayı en fazla durdurur (etkin kütleler 1/m + R²/I ve sin²θ/m + R²/I);
  toplam büyüklük μ_c J_n ile sınırlıdır. s ekseni falsonun açıya etkisini, t ekseni bandın üst/alt spini
  kırmasını modeller (Faz 5'te eklendi; öncesinde top banttan dönünce üst spini koruyup aşırı yavaşlıyordu).
- Sınırlamalar: bandın esnemesi, çarpışma süresi ve çuhayla eşzamanlı sürtünme yok (Mathavan modeli
  Faz 5'te değerlendirilecek).

## Top-top çarpışması (`resolveBallBall`)

Eşit kütle, n: a'dan b'ye birim normal.

- Normal: J_n = (1 + e_b) (m/2) ((v_a − v_b) · n).
- Throw: temas noktalarının bağıl kayması s'ye zıt, J_t = min(μ_b J_n, m |s| / 7).
- İmpulsun dikey bileşeni yalnızca dönmeyi etkiler (top masadan kalkmaz).
- Doğrusal momentum korunur, enerji artmaz (property testleri).

## Zaman adımı ve determinizm

- `simulate` sabit adım kullanır (varsayılan 1 ms). Zaman n · dt olarak hesaplanır.
- Faz geçişleri adım içinde analitik anda yapılır; olay kaydının zaman çözünürlüğü dt'dir.
- `Math.random`, `Date.now` yok; aynı ortamda aynı girdi bit-bit aynı çıktıyı verir.

## Kalibrasyon (Faz 5, `npm run calibrate`)

| Hız   | Toplam yol | Bant | Süre  |
| ----- | ---------- | ---- | ----- |
| 1 m/s | 2,72 m     | 1    | 7,4 s |
| 2 m/s | 4,65 m     | 2    | 8,1 s |
| 3 m/s | 6,38 m     | 3    | 8,5 s |
| 4 m/s | 7,82 m     | 4    | 9,3 s |
| 5 m/s | 9,35 m     | 5    | 9,2 s |

Falsosuz düz vuruş, (0,3; 0,3) noktasından 23°. Açılış diziliminden 540 rastgele yönlü vuruşta sayı: 3 m/s'de 1,
4 m/s'de 5. Bant başına hız kaybı hâlâ yüksek görünüyor; gerçek vuruş ölçümüyle karşılaştırılmalı.

## Kaynaklar

- [pooltool karambol ön ayarı (BILLIARD_GENERIC)](https://pooltool.readthedocs.io/en/latest/_modules/pooltool/objects/ball/params.html)
- [D. G. Alciatore, "Throw" makalesi, Billiards Digest, Nisan 2005](https://billiards.colostate.edu:443/bd_articles/2005/april05.pdf)
- [H.-C. Kim, "Collision of two spinning billiard balls and the role of table", 2024](https://arxiv.org/html/2402.13258v1)

Hareket ve çarpışma modelleri, bilardo fiziği literatüründeki standart katı küre ve impuls modelleridir (ör. W. Leckie, M. Greenspan,
"An Event-Based Pool Physics Simulator", 2005; D. G. Alciatore'nin bilardo fiziği teknik notları).
Parametre değerleri yaklaşık başlangıç değerleridir ve doğrulanmış ölçüm değildir.
