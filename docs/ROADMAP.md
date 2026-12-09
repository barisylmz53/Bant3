# Yol haritası

Her faz küçük görevlere bölünür. Her görev `npm run check` (container içinde) yeşil olmadan
kapanmaz. Her fazın sonunda bir kapı (gate) vardır.

| Faz   | Kapsam                                                                                   | Kapı                                                         | Durum                      |
| ----- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------- |
| 0     | Altyapı: iskelet, Docker, test araçları, CI dosyası, dokümanlar                          | `docker compose up` ile boş masa görünür; check ve E2E yeşil | Tamamlandı (bkz. PROGRESS) |
| 1     | Fizik çekirdeği, tek top: kayma, yuvarlanma, spin sönümü, durma; `step` + `simulateShot` | Analitik çözüm ve determinizm testleri geçer                 | Sırada                     |
| 2     | Çarpışmalar: top-bant, top-top, swept tespit, olay listesi                               | Korunum, simetri ve golden testleri geçer                    | Planlandı                  |
| 3     | Görselleştirme ve etkileşim: renderer, vuruş girişi, oynatma kontrolleri                 | Playwright ile vuruş yapılır, toplar durur                   | Planlandı                  |
| 4     | 3 bant kuralları: sayı tespiti, sıra, skor                                               | Bilinen senaryolar doğru sınıflandırılır                     | Planlandı                  |
| 5     | Kalibrasyon: parametreleri gerçek vuruşlarla karşılaştırma, masse                        | Kalibrasyon raporu                                           | Planlandı                  |
| Sonra | Vuruş optimizasyonu, AI önerileri, RL, kamera analizi, production deployment             | Ayrı planlanacak                                             | -                          |

## Faz 2 görevleri (taslak)

1. Masa sınırları ve bant geometrisi (`TableSpec` genişletmesi)
2. Top-bant çarpışma zamanı (adım içi, swept) ve olay listesi
3. Top-bant çarpışma modeli: önce restitüsyon, sonra bant yüksekliği + falso etkisi
4. Top-top çarpışma zamanı ve aynı adımda çoklu çarpışma sıralaması
5. Top-top çarpışma modeli: momentum, restitüsyon, throw
6. Korunum, simetri ve golden (referans vuruş) testleri
7. `docs/PHYSICS.md` güncellemesi
