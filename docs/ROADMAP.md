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

## Faz 1 görevleri (taslak)

1. `src/physics/math`: Vec2/Vec3 yardımcıları ve testleri
2. `PhysicsParams` ve top/masa modeli (SI), varsayılan parametreler ve kaynakları
3. Kayma fazı: sürtünme ile hız ve spin değişimi (kapalı form) + analitik testler
4. Kayma → yuvarlanma geçiş zamanı + testler
5. Yuvarlanma ve durma, dikey spin (ωz) sönümü + testler
6. `step(state, params, dt)` fixed timestep + determinizm testi
7. `simulateShot` headless API + integration testi
8. `docs/PHYSICS.md` denklemleri ve parametre tablosu
