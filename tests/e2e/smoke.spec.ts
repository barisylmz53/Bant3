import { expect, test } from '@playwright/test';

test('uygulama açılır, masa ve toplar çizilir', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Bant3' })).toBeVisible();
  await expect(page.getByTestId('status')).toHaveText('Nişan al ve vur');
  const canvas = page.getByTestId('table-canvas');
  await expect(canvas).toBeVisible();

  // Kırmızı top masanın 3/4 noktasında (canvas koordinatı) çizilmiş olmalı.
  const red = await canvas.evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    // 960x520 canvas, margin 24: oyun alanı yatayda ortalanır
    const scale = Math.min((c.width - 48) / 2.84, (c.height - 48) / 1.42);
    const x = (c.width - 2.84 * scale) / 2 + 0.75 * 2.84 * scale;
    const y = c.height / 2;
    return Array.from(ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data);
  });
  expect(red).toEqual([0xc9, 0x30, 0x2c, 255]);
  expect(errors).toEqual([]);
});

test('vuruş yapılır, toplar hareket eder ve durur', async ({ page }) => {
  await page.goto('/');
  const canvas = page.getByTestId('table-canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canvas yok');

  // Masanın sağ üst bölgesine nişan al, falso seç, güç ayarla.
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.25);
  await page.getByTestId('spin-picker').click({ position: { x: 70, y: 40 } });
  await expect(page.getByTestId('spin-value')).not.toHaveText('yan 0.00 · yükseklik 0.00');
  await page.getByTestId('power').fill('4');

  await page.getByRole('button', { name: 'Vur' }).click();
  await expect(page.getByTestId('status')).toHaveText('Toplar hareket ediyor');

  await page.getByRole('button', { name: 'Sona atla' }).click();
  await expect(page.getByTestId('status')).toHaveText('Toplar durdu');
  await expect(page.getByTestId('shot-summary')).toContainText(/beyaz: \d+ bant, \d+ top teması/);

  await expect(page.getByTestId('shot-summary')).toContainText(/Sayı/);

  // Bitişte yeni vuruş yapılabilir.
  await expect(page.getByRole('button', { name: 'Vur' })).toBeEnabled();
});

test('kaçırılan vuruşta sıra Oyuncu 2 (sarı) ye geçer, Yeni oyun sıfırlar', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('turn')).toHaveText('Sıra: Oyuncu 1 (beyaz)');
  const canvas = page.getByTestId('table-canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canvas yok');

  // Çok yavaş, alt banda doğru: hiçbir topa ulaşamaz, sayı olamaz.
  await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.95);
  await page.getByTestId('power').fill('0.5');
  await page.getByRole('button', { name: 'Vur' }).click();
  await page.getByRole('button', { name: 'Sona atla' }).click();

  await expect(page.getByTestId('shot-summary')).toContainText('Sayı değil');
  await expect(page.getByTestId('turn')).toHaveText('Sıra: Oyuncu 2 (sarı)');
  await expect(page.getByTestId('score-0')).toContainText('0');

  await page.getByRole('button', { name: 'Yeni oyun' }).click();
  await expect(page.getByTestId('turn')).toHaveText('Sıra: Oyuncu 1 (beyaz)');
});

test('fizik ayarları değiştirilebilir ve varsayılana döner', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Fizik ayarları').click();
  const slider = page.getByTestId('param-cushionRestitution');
  await slider.fill('0.95');
  await expect(page.getByTestId('physics-panel')).toContainText('Bant esnekliği (ec): 0.95');
  await page.getByRole('button', { name: 'Varsayılana dön' }).click();
  await expect(page.getByTestId('physics-panel')).toContainText('Bant esnekliği (ec): 0.85');
});
