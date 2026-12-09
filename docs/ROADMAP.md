# Yol haritası

Her faz küçük görevlere bölünür. Her görev `npm run check` (container içinde) yeşil olmadan
kapanmaz. Her fazın sonunda bir kapı (gate) vardır.

| Faz   | Kapsam                                                                                                             | Kapı                                                                              | Durum      |
| ----- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ---------- |
| 0     | Altyapı: iskelet, Docker, test araçları, CI dosyası, dokümanlar                                                    | `docker compose up` ile boş masa görünür; check ve E2E yeşil                      | Tamamlandı |
| 1     | Fizik çekirdeği, tek top: kayma, yuvarlanma, spin sönümü, durma; `step` + `simulateShot`                           | Analitik çözüm ve determinizm testleri geçer                                      | Tamamlandı |
| 2     | Çarpışmalar: top-bant, top-top, swept tespit, olay listesi                                                         | Korunum, simetri ve golden testleri geçer                                         | Tamamlandı |
| 3     | Görselleştirme ve etkileşim: renderer, vuruş girişi, oynatma kontrolleri                                           | Playwright ile vuruş yapılır, toplar durur                                        | Tamamlandı |
| 4     | 3 bant kuralları: sayı tespiti, sıra, skor                                                                         | Bilinen senaryolar doğru sınıflandırılır                                          | Tamamlandı |
| 5     | Kalibrasyon: parametreleri gerçek vuruşlarla karşılaştırma, masse                                                  | Kalibrasyon raporu                                                                | Tamamlandı |
| 6     | Oyun arayüzü: ıstaka, güç, falso topu, hayalet top ve doluluk göstergesi, geliştirici modu                         | Playwright ile nişan, vuruş, geliştirici paneli                                   | Tamamlandı |
| 7     | Telefon: yatay dokunmatik düzen, PWA, geçici paylaşım linki                                                        | Telefon görünümünde Playwright testleri                                           | Tamamlandı |
| 8     | Ana menü (Antrenman, 1v1, Online yakında), antrenman araçları: Baştan, Tekrar, Taşı                                | Playwright ile menü ve antrenman akışı                                            | Tamamlandı |
| 9     | Türkçe / İngilizce arayüz, cihaz diline göre varsayılan                                                            | Playwright ile dil değiştirme                                                     | Tamamlandı |
| 10    | Atış rehberi: Turnike, Efe kare, Brikol, Ters falso (havuz, örümcek, perde, viyana tarifi bekliyor)                | Integration ile atışların sayı olması, Playwright ile rehber akışı                | Tamamlandı |
| 11    | Ses (WebAudio), titreşim (Android; iPhone uygulama sürümünde), yeniden izleme ve yavaş çekim                       | Unit ile çarpma şiddeti, Playwright ile tekrar ve ses ayarı                       | Tamamlandı |
| 12    | Mobil oynanış: teğet ve ivmeli parmak nişanı, karesel güç ölçeği, sonuç belli olunca hızlı oynatma, falso büyüteci | Unit ile güç eşlemesi ve tempo, Playwright ile parmak nişanı, büyüteç ve hızlanma | Tamamlandı |
| Sonra | Vuruş optimizasyonu, AI önerileri, RL, kamera analizi, production deployment                                       | Ayrı planlanacak                                                                  | -          |

## Sıradaki işler (geri bildirime göre)

1. Ölçüm: masanın üstten çekilmiş vuruş videolarından yol, süre ve bant sayısı; `calibrate` raporuyla karşılaştırma
2. Bant modeli: Han 2005 / Mathavan modelini değerlendir (bant başına hız kaybı)
3. Masse, ıstaka eğimi, squirt
4. Sonra: vuruş optimizasyonu (headless arama), AI önerileri, RL ortamı, kamera analizi
5. Arayüz: ses efektleri, titreşim, vuruş tekrarı
6. App Store: Capacitor ile iOS paketi, ikon/splash, TestFlight (Apple Developer hesabı gerekir)
7. Online mod: eşleştirme ve gerçek zamanlı oyun için backend gerekir (ayrı ADR ve onay)
