# Proje

## Amaç

Bant3, 3 bant karambol bilardosu için fizik tabanlı bir simülasyon ve yapay zekâ platformudur.
Eğlence amaçlı başladı; ileride ürünleşme veya production kullanımı mümkün olduğu için kalite,
test ve dokümantasyon baştan ciddiye alınır.

## Uzun vadeli hedefler

- Gerçekçi bilardo fiziği simülasyonu
- Top hareketleri, çarpışmalar, falso ve bant etkileşimleri
- Otomatik vuruş optimizasyonu
- Yapay zekâ destekli vuruş önerileri
- Reinforcement Learning ile bilardo öğrenen model
- Kamera üzerinden gerçek bilardo masası analizi

## Şu anki kapsam

İlk aşama yalnızca **2D simülasyon ve fizik motoru**dur. Backend, veritabanı, Python/FastAPI,
production deployment (nginx) ve ek servisler ihtiyaç duyulana kadar ertelenmiştir.

## Teknoloji

React, TypeScript (strict), Vite, HTML5 Canvas, kendi fizik motoru, Docker, Docker Compose,
Vitest, Playwright, ESLint, Prettier, GitHub Actions. Sürümler ve gerekçeler: `DECISIONS.md`.

## Geliştirme ortamı

Docker-first: host'ta yalnızca Docker Desktop, WSL2 ve Git. Kurallar: `../AGENTS.md`.
