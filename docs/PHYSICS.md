# Fizik modeli

Durum: **Faz 0**. Bu dosya Faz 1-2'de denklemler ve parametrelerle doldurulacak.
Şimdilik yalnızca birimler, masa ölçüleri ve kararlaştırılan yaklaşım yazılıdır.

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

Top kütlesi, sürtünme ve restitüsyon katsayıları Faz 1-2'de kaynaklarıyla eklenecek.

## Yaklaşım

- Koordinatlar: masa düzlemi x (uzun kenar), y (kısa kenar); orijin oyun alanının bir köşesi.
- Top durumu 2D konum + 2D doğrusal hız + 3D açısal hız (falso ve kayma için gerekli).
- Hareket fazları: kayma, yuvarlanma, yerinde dönme, durma. Her fazda ivme sabit olduğundan
  adım içinde kapalı formda ilerletilir.
- Fixed timestep (varsayılan 1 ms). Adım içi çarpışmalar analitik zamanla bulunur.
- Top-top: restitüsyon + top yüzeyi sürtünmesi (throw). Top-bant: bant yüksekliğini dikkate alan
  impuls modeli. Kullanılacak kaynak modeller Faz 2 başında seçilip burada belgelenecek.
