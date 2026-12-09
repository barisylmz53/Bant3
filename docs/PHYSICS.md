# Fizik modeli

Durum: **Faz 1** tamam: tek topun serbest hareketi (kayma, yuvarlanma, spin sönümü, durma) ve ıstaka vuruşu.
Çarpışmalar (top-bant, top-top) Faz 2'de eklenecek.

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

Varsayılanlar yaklaşık başlangıç değerleridir; Faz 5'te ölçümle kalibre edilecek.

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

- Sağ falso (a > 0) ωz > 0 üretir; bant çarpışmasında top sağa açılır (Faz 2'de doğrulanacak).
- b = 2/5 doğal yuvarlanmadır (kayma yok). Kayma sonunda hız 5/7 · V · (1 + b) olur;
  b ≥ −0,5 için tek top geri dönmez.
- √(a² + b²) ≤ 0,5 sınırı (miscue). Masse, squirt ve ıstaka eğimi Faz 5'te.

## Zaman adımı ve determinizm

- `simulate` sabit adım kullanır (varsayılan 1 ms). Zaman n · dt olarak hesaplanır.
- Faz geçişleri adım içinde analitik anda yapılır; olay kaydının zaman çözünürlüğü dt'dir.
- `Math.random`, `Date.now` yok; aynı ortamda aynı girdi bit-bit aynı çıktıyı verir.

## Kaynaklar

Model, bilardo fiziği literatüründeki standart katı küre modelidir (ör. W. Leckie, M. Greenspan,
"An Event-Based Pool Physics Simulator", 2005; D. G. Alciatore'nin bilardo fiziği teknik notları).
Parametre değerleri yaklaşık başlangıç değerleridir ve doğrulanmış ölçüm değildir.
