import { expect, test } from '@playwright/test';

test('uygulama açılır ve boş masa çizilir', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Bant3' })).toBeVisible();
  await expect(page.getByTestId('status')).toContainText('Faz 0');

  const canvas = page.getByTestId('table-canvas');
  await expect(canvas).toBeVisible();

  // Canvas'ın ortasındaki piksel çuha rengi olmalı (boş değil).
  const centerPixel = await canvas.evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    return Array.from(ctx.getImageData(c.width / 2, c.height / 2, 1, 1).data);
  });
  expect(centerPixel).toEqual([0x1f, 0x6f, 0x4a, 255]);
  expect(errors).toEqual([]);
});
