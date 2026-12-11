// E2E container imajının Playwright sürümü ile package.json içindeki
// @playwright/test sürümünün aynı olduğunu doğrular. Farklıysa tarayıcı
// ikilileri bulunamaz; bu yüzden test başlamadan hata verir.
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const compose = readFileSync(new URL('../compose.yaml', import.meta.url), 'utf8');

const wanted = pkg.devDependencies['@playwright/test'];
const match = compose.match(/mcr\.microsoft\.com\/playwright:v([\d.]+)-/);
const imageVersion = match?.[1];

if (imageVersion !== wanted) {
  console.error(
    `Playwright sürüm uyuşmazlığı: compose.yaml imajı v${imageVersion ?? '?'}, package.json @playwright/test ${wanted}.`,
  );
  process.exit(1);
}
console.log(`Playwright sürümleri uyumlu: ${wanted}`);
