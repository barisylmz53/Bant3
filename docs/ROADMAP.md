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

## Faz 3 görevleri (taslak)

1. Başlangıç dizilimi (3 top) ve `render` katmanında topları çizme
2. `requestAnimationFrame` + accumulator ile sabit adımlı oynatma, interpolasyon
3. Vuruş girişi: yön (fare/dokunma), güç, falso noktası seçici
4. Oynat / durdur / yavaşlat / adım adım, yörünge izi
5. Durum özeti (`data-testid`) ve Playwright E2E: vuruş yap, toplar dursun
