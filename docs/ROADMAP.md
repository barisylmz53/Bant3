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

## Faz 4 görevleri (taslak)

1. `src/game`: olay listesinden 3 bant sayı kararı (ikinci topa değmeden önce en az 3 bant)
2. Oyuncu sırası, skor, ıstaka topunun oyuncuya göre değişmesi (beyaz/sarı)
3. Kural integration testleri: bilinen sayı, eksik bant, tek top teması, faul senaryoları
4. Arayüzde skor ve "sayı / sayı değil" göstergesi + E2E
