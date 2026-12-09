import { expect, test, type Page } from '@playwright/test';

/** Masada, canvas'ın göreli (0..1) noktasına basıp bırakır: nişan alır. */
async function aimAt(page: Page, fx: number, fy: number) {
  const box = await page.getByTestId('table-canvas').boundingBox();
  if (!box) throw new Error('canvas yok');
  await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy);
  await page.mouse.down();
  await page.mouse.up();
}

/** Güç çubuğunu klavyeyle ayarlar: Home = en düşük (0,5 m/s), Shift+↑ = +1, ↑ = +0,1. */
async function setPower(page: Page, value: number) {
  const bar = page.getByTestId('power');
  await bar.focus();
  await bar.press('Home');
  let v = 0.5;
  while (value - v >= 1 - 1e-9) {
    await bar.press('Shift+ArrowUp');
    v += 1;
  }
  while (value - v >= 0.1 - 1e-9) {
    await bar.press('ArrowUp');
    v += 0.1;
  }
  await expect(bar).toHaveAttribute('aria-valuenow', String(value));
}

test('uygulama açılır, masa, toplar ve nişan yardımı çizilir', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Bant3' })).toBeVisible();
  await expect(page.getByTestId('status')).toHaveText('Nişan al ve vur');
  const canvas = page.getByTestId('table-canvas');
  await expect(canvas).toBeVisible();

  // Kırmızı top masanın 3/4 noktasında çizilmiş olmalı (görüş alanı: 1280x700, kenar %10).
  const red = await canvas.evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const dpr = c.width / 1280;
    const margin = Math.round(Math.min(1280 / 2.84, 700 / 1.42) * 0.1);
    const scale = Math.min((1280 - 2 * margin) / 2.84, (700 - 2 * margin) / 1.42);
    const x = (1280 - 2.84 * scale) / 2 + 0.75 * 2.84 * scale;
    const y = 350;
    return Array.from(ctx.getImageData(Math.round(x * dpr), Math.round(y * dpr), 1, 1).data);
  });
  if (!red) throw new Error('piksel okunamadı');
  const [r = 0, g = 0, b = 0] = red;
  expect(r).toBeGreaterThan(150);
  expect(g).toBeLessThan(90);
  expect(b).toBeLessThan(90);

  // Açılışta kırmızıya nişanlı: isabet göstergesi doluluk gösterir.
  await expect(page.getByTestId('hit-label')).toHaveText(/Tam dolu|3\/4|1\/2|1\/4|İnce/);
  // Fizik ayarları oyuncuya gösterilmez.
  await expect(page.getByTestId('physics-panel')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('ince nişan ve antrenman yolu çalışır', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const angle = page.getByTestId('angle');
  const before = await angle.textContent();
  await page.getByRole('button', { name: 'Sola çevir' }).click();
  await expect(angle).not.toHaveText(before ?? '');
  await page.keyboard.press('ArrowRight');
  await expect(angle).toHaveText(before ?? '');

  // Sınırdaki falso noktası (yuvarlama) vuruşu bozmamalı.
  await page.getByTestId('path-toggle').check();
  await page.getByTestId('spin-picker').click({ position: { x: 90, y: 30 } });
  await expect(page.getByTestId('spin-value')).toContainText('sağ falso');
  await page.getByRole('button', { name: 'Vur' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('vuruş yapılır, toplar hareket eder ve durur', async ({ page }) => {
  await page.goto('/');
  await aimAt(page, 0.8, 0.25);
  await page.getByTestId('spin-picker').click({ position: { x: 70, y: 40 } });
  await expect(page.getByTestId('spin-value')).not.toHaveText('orta');
  await setPower(page, 4);

  await page.getByRole('button', { name: 'Vur' }).click();
  await expect(page.getByTestId('status')).toHaveText('Toplar hareket ediyor');

  await page.getByRole('button', { name: 'Sona atla' }).click();
  await expect(page.getByTestId('shot-summary')).toContainText(/beyaz: \d+ bant, \d+ top teması/);
  await expect(page.getByTestId('shot-summary')).toContainText(/Sayı/);
  await expect(page.getByRole('button', { name: 'Vur' })).toBeEnabled();
});

test('kaçırılan vuruşta sıra Oyuncu 2 (sarı) ye geçer, Yeni oyun sıfırlar', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('turn')).toHaveText('Sıra: Oyuncu 1 (beyaz)');

  // Çok yavaş, alt banda doğru: hiçbir topa ulaşamaz, sayı olamaz.
  await aimAt(page, 0.25, 0.95);
  await setPower(page, 0.5);
  await page.getByRole('button', { name: 'Vur' }).click();
  await page.getByRole('button', { name: 'Sona atla' }).click();

  await expect(page.getByTestId('shot-summary')).toContainText('Sayı değil');
  await expect(page.getByTestId('turn')).toHaveText('Sıra: Oyuncu 2 (sarı)');
  await expect(page.getByTestId('score-0')).toContainText('0');

  await page.getByRole('button', { name: 'Yeni oyun' }).click();
  await expect(page.getByTestId('turn')).toHaveText('Sıra: Oyuncu 1 (beyaz)');
});

test('geliştirici modunda fizik ayarları değiştirilebilir ve varsayılana döner', async ({
  page,
}) => {
  await page.goto('/?dev');
  await page.getByText('Fizik ayarları').click();
  const slider = page.getByTestId('param-cushionRestitution');
  await slider.fill('0.95');
  await expect(page.getByTestId('physics-panel')).toContainText('Bant esnekliği (ec): 0.95');
  await page.getByRole('button', { name: 'Varsayılana dön' }).click();
  await expect(page.getByTestId('physics-panel')).toContainText('Bant esnekliği (ec): 0.85');
});

test.describe('telefon (yatay, dokunmatik)', () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

  test('kontroller ekrana sığar, dokunarak nişan alınır ve vurulur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // Sayfa kaymaz: içerik ekran yüksekliğini aşmaz.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    for (const id of ['table-canvas', 'spin-picker', 'power', 'hit-indicator']) {
      await expect(page.getByTestId(id)).toBeInViewport();
    }
    await expect(page.getByRole('button', { name: 'Vur' })).toBeInViewport();

    // Kısa dokunuş: nişan dokunulan yere döner.
    const angle = page.getByTestId('angle');
    const before = await angle.textContent();
    const box = await page.getByTestId('table-canvas').boundingBox();
    if (!box) throw new Error('canvas yok');
    await page.touchscreen.tap(box.x + box.width * 0.5, box.y + box.height * 0.85);
    await expect(angle).not.toHaveText(before ?? '');

    // Güç çubuğu dikey: alttan yukarı doğru artar.
    const bar = page.getByTestId('power');
    const pb = await bar.boundingBox();
    if (!pb) throw new Error('güç çubuğu yok');
    expect(pb.height).toBeGreaterThan(pb.width);
    await page.touchscreen.tap(pb.x + pb.width / 2, pb.y + pb.height * 0.9);
    const low = Number(await bar.getAttribute('aria-valuenow'));
    await page.touchscreen.tap(pb.x + pb.width / 2, pb.y + pb.height * 0.1);
    const high = Number(await bar.getAttribute('aria-valuenow'));
    expect(high).toBeGreaterThan(low);

    await page.getByRole('button', { name: 'Vur' }).tap();
    await expect(page.getByTestId('status')).toHaveText('Toplar hareket ediyor');
    await page.getByRole('button', { name: 'Sona atla' }).tap();
    await expect(page.getByTestId('shot-summary')).toContainText(/Sayı/);
    expect(errors).toEqual([]);
  });

  test('dikey tutulunca yan çevirme uyarısı gösterilir', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByText('Telefonu yan çevir')).toBeVisible();
  });
});
