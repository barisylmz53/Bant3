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

## Faz 5 görevleri (taslak)

1. Ölçüm: gerçek vuruş videolarından (masa üstten) top yolları ve süreler; ya da literatür değerleri
2. Parametre kalibrasyonu: μs, μr, μsp, bant restitüsyonu/sürtünmesi (headless arama)
3. Bant modeli: Mathavan modelini değerlendir (karambolde uzun vuruşlar için önemli)
4. Masse ve ıstaka eğimi, squirt
5. Kalibrasyon raporu ve golden testlerin bilinçli güncellemesi

Not: Şu anki parametrelerle 4 m/s civarı vuruşlar açılış diziliminden 3 bantlı sayı üretmekte zorlanıyor
(1440 vuruşluk taramada yalnızca 5,5 m/s vuruşlarda 4 sayı bulundu); bu, bant enerji kaybının fazla
olabileceğine işaret ediyor ve Faz 5'in ilk konusu.
