import { expect, test, type Page } from '@playwright/test';

// Bu testler 2D görünümde piksel okur; 3D testleri görünümü kendisi seçer.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const key = 'bant3.settings';
    const s = JSON.parse(localStorage.getItem(key) ?? '{}') as { view?: string };
    if (!s.view) localStorage.setItem(key, JSON.stringify({ ...s, view: '2d' }));
  });
});

/** 3D görünümle başlatır (WebGL). */
async function use3d(page: Page, view: 'behind' | 'top' = 'behind') {
  await page.addInitScript((v) => {
    localStorage.setItem('bant3.settings', JSON.stringify({ view: v }));
  }, view);
}

/** Ana menüden bir oyun modu başlatır. */
async function start(page: Page, mode: 'training' | 'versus') {
  await page.goto('/');
  await page.getByTestId(`mode-${mode}`).click();
  await expect(page.getByTestId('table-canvas')).toBeVisible();
}

/** Masadaki (metre) noktanın canvas üzerindeki ekran koordinatı (görüş alanı 1280x700, kenar %10). */
async function screenPoint(page: Page, xm: number, ym: number) {
  const box = await page.getByTestId('table-canvas').boundingBox();
  if (!box) throw new Error('canvas yok');
  const margin = Math.round(Math.min(1280 / 2.84, 700 / 1.42) * 0.1);
  const scale = Math.min((1280 - 2 * margin) / 2.84, (700 - 2 * margin) / 1.42);
  const ox = (1280 - 2.84 * scale) / 2;
  const oy = (700 - 1.42 * scale) / 2;
  const k = box.width / 1280;
  return { x: box.x + (ox + xm * scale) * k, y: box.y + (oy + (1.42 - ym) * scale) * k };
}

/** Canvas'ta masadaki (metre) noktanın piksel rengi */
async function pixelAt(page: Page, xm: number, ym: number) {
  return page.getByTestId('table-canvas').evaluate(
    (el, [x, y]) => {
      const c = el as HTMLCanvasElement;
      const ctx = c.getContext('2d');
      if (!ctx) return [0, 0, 0, 0];
      const dpr = c.width / 1280;
      const margin = Math.round(Math.min(1280 / 2.84, 700 / 1.42) * 0.1);
      const scale = Math.min((1280 - 2 * margin) / 2.84, (700 - 2 * margin) / 1.42);
      const px = (1280 - 2.84 * scale) / 2 + (x ?? 0) * scale;
      const py = (700 - 1.42 * scale) / 2 + (1.42 - (y ?? 0)) * scale;
      return Array.from(ctx.getImageData(Math.round(px * dpr), Math.round(py * dpr), 1, 1).data);
    },
    [xm, ym],
  );
}

const isRed = ([r = 0, g = 0, b = 0]: number[]) => r > 150 && g < 90 && b < 90;

/** Masada, canvas'ın göreli (0..1) noktasına basıp bırakır: nişan alır. */
async function aimAt(page: Page, fx: number, fy: number) {
  const box = await page.getByTestId('table-canvas').boundingBox();
  if (!box) throw new Error('canvas yok');
  await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy);
  await page.mouse.down();
  await page.mouse.up();
}

/** Güç çubuğunu klavyeyle yüzdeye ayarlar: Home = %0, Shift+↑ = +10, ↑ = +1. */
async function setPower(page: Page, pct: number) {
  const bar = page.getByTestId('power');
  await bar.focus();
  await bar.press('Home');
  for (let i = 0; i < Math.floor(pct / 10); i++) await bar.press('Shift+ArrowUp');
  for (let i = 0; i < pct % 10; i++) await bar.press('ArrowUp');
  await expect(bar).toHaveAttribute('aria-valuenow', String(pct));
}

test('uygulama açılır, masa, toplar ve nişan yardımı çizilir', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  await expect(page.getByTestId('main-menu')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bant3' })).toBeVisible();
  await expect(page.getByTestId('mode-online')).toBeDisabled();
  await page.getByTestId('mode-versus').click();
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
  await start(page, 'training');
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
  await start(page, 'versus');
  await aimAt(page, 0.8, 0.25);
  await page.getByTestId('spin-picker').click({ position: { x: 70, y: 40 } });
  await expect(page.getByTestId('spin-value')).not.toHaveText('orta');
  await setPower(page, 68);

  await page.getByRole('button', { name: 'Vur' }).click();
  await expect(page.getByTestId('status')).toHaveText(/^Toplar hareket ediyor/);

  await page.getByRole('button', { name: 'Sona atla' }).click();
  await expect(page.getByTestId('shot-summary')).toContainText(/beyaz: \d+ bant, \d+ top teması/);
  await expect(page.getByTestId('shot-summary')).toContainText(/Sayı/);
  await expect(page.getByRole('button', { name: 'Vur' })).toBeEnabled();
});

test('kaçırılan vuruşta sıra Oyuncu 2 (sarı) ye geçer, Yeni oyun sıfırlar', async ({ page }) => {
  await start(page, 'versus');
  await expect(page.getByTestId('turn')).toHaveText('Sıra: Oyuncu 1 (beyaz)');

  // Çok yavaş, alt banda doğru: hiçbir topa ulaşamaz, sayı olamaz.
  await aimAt(page, 0.25, 0.95);
  await setPower(page, 0);
  await page.getByRole('button', { name: 'Vur' }).click();
  await page.getByRole('button', { name: 'Sona atla' }).click();

  await expect(page.getByTestId('shot-summary')).toContainText('Sayı değil');
  await expect(page.getByTestId('turn')).toHaveText('Sıra: Oyuncu 2 (sarı)');
  await expect(page.getByTestId('score-0')).toContainText('0');

  await page.getByRole('button', { name: 'Yeni oyun' }).click();
  await expect(page.getByTestId('turn')).toHaveText('Sıra: Oyuncu 1 (beyaz)');
});

test('vuruş yeniden izlenir: yavaş çekim, sarma; skor değişmez', async ({ page }) => {
  await start(page, 'versus');
  await aimAt(page, 0.25, 0.95);
  await setPower(page, 45);
  await expect(page.getByTestId('replay')).toHaveCount(0);
  await page.getByRole('button', { name: 'Vur' }).click();
  await expect(page.getByTestId('timeline')).toBeVisible();
  await page.getByRole('button', { name: 'Sona atla' }).click();
  const turn = await page.getByTestId('turn').textContent();
  const summary = await page.getByTestId('shot-summary').textContent();

  await page.getByTestId('replay').click();
  await expect(page.getByTestId('status')).toHaveText('Yeniden izleniyor');
  await expect(page.getByTestId('turn')).toHaveText(turn ?? '');
  await page.getByRole('button', { name: '½×' }).click();
  await expect(page.getByRole('button', { name: '½×' })).toHaveClass(/on/);

  // Duraklat, geri sar, sonra zaman çizelgesiyle sona git.
  await page.getByRole('button', { name: 'Duraklat' }).click();
  await expect(page.getByTestId('status')).toHaveText('Duraklatıldı');
  const timeline = page.getByTestId('timeline');
  await timeline.fill('0.5');
  await expect(timeline).toHaveValue('0.5');
  await page.getByRole('button', { name: 'Geri sar' }).click();
  await expect(timeline).toHaveValue('0');
  const max = await timeline.getAttribute('max');
  await timeline.fill(max ?? '0');
  await expect(page.getByTestId('status')).toHaveText('Toplar durdu');
  await expect(page.getByTestId('turn')).toHaveText(turn ?? '');
  await expect(page.getByTestId('shot-summary')).toHaveText(summary ?? '');
});

test('ses ayarı oyunda kapatılır ve menüde hatırlanır', async ({ page }) => {
  await start(page, 'training');
  const toggle = page.getByTestId('sound-toggle');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(page.getByTestId('setting-sound')).toContainText('Ses: Kapalı');
  await page.getByTestId('setting-sound').click();
  await expect(page.getByTestId('setting-sound')).toContainText('Ses: Açık');
});

test('3D: masa çizilir, dokunarak nişan alınır, vuruş oynar, görünüm değişir', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await use3d(page);
  await start(page, 'versus');
  const toggle = page.getByTestId('view-toggle');
  await expect(toggle).toContainText('3D');
  // WebGL çizdi: canvas boş değil (masanın mavisi görünür)
  const canvas = page.getByTestId('table-canvas');
  await page.waitForTimeout(500);
  const shot = await canvas.screenshot();
  expect(shot.length).toBeGreaterThan(5000);

  const angle = page.getByTestId('angle');
  const before = await angle.textContent();
  await aimAt(page, 0.3, 0.55);
  await expect(angle).not.toHaveText(before ?? '');

  await page.getByRole('button', { name: 'Vur' }).click();
  await expect(page.getByTestId('status')).toHaveText(/^Toplar hareket ediyor/);
  await page.getByRole('button', { name: 'Sona atla' }).click();
  await expect(page.getByTestId('shot-summary')).toContainText(/Sayı/);

  await toggle.click();
  await expect(toggle).toContainText('Üst');
  await toggle.click();
  await expect(toggle).toContainText('2D');
  await toggle.click();
  await expect(toggle).toContainText('3D');
  expect(errors).toEqual([]);
});

test('geliştirici modunda fizik ayarları değiştirilebilir ve varsayılana döner', async ({
  page,
}) => {
  await page.goto('/?dev');
  await page.getByTestId('mode-training').click();
  await page.getByText('Fizik ayarları').click();
  const slider = page.getByTestId('param-cushionRestitution');
  await slider.fill('0.95');
  await expect(page.getByTestId('physics-panel')).toContainText('Bant esnekliği (ec): 0.95');
  await page.getByRole('button', { name: 'Varsayılana dön' }).click();
  await expect(page.getByTestId('physics-panel')).toContainText('Bant esnekliği (ec): 0.85');
});

test('antrenman: Taşı ile top yerleştirilir, Tekrar son atışı geri alır, Baştan sıfırlar', async ({
  page,
}) => {
  await start(page, 'training');
  await expect(page.getByTestId('turn')).toHaveText('Antrenman · beyaz top');
  await expect(page.getByRole('button', { name: /Tekrar/ })).toBeDisabled();

  // Kırmızıyı (3L/4, W/2) masanın ortasına taşı.
  expect(isRed(await pixelAt(page, 2.13, 0.71))).toBe(true);
  await page.getByRole('button', { name: /Taşı/ }).click();
  await expect(page.getByTestId('status')).toHaveText('Topları sürükleyerek yerleştir');
  const from = await screenPoint(page, 2.13, 0.71);
  const to = await screenPoint(page, 1.42, 1.1);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  await page.getByRole('button', { name: /Bitti/ }).click();
  expect(isRed(await pixelAt(page, 1.42, 1.1))).toBe(true);
  expect(isRed(await pixelAt(page, 2.13, 0.71))).toBe(false);

  // Vur, sonra Tekrar: dizilim atıştan önceki hâline döner, atış sayılır.
  await page.getByRole('button', { name: 'Vur' }).click();
  await page.getByRole('button', { name: 'Sona atla' }).click();
  await expect(page.getByTestId('training-shots')).toContainText('1');
  await page.getByRole('button', { name: /Tekrar/ }).click();
  await expect(page.getByTestId('status')).toHaveText('Nişan al ve vur');
  expect(isRed(await pixelAt(page, 1.42, 1.1))).toBe(true);

  // Baştan: açılış dizilimi ve istatistik sıfır.
  await page.getByRole('button', { name: /Baştan/ }).click();
  expect(isRed(await pixelAt(page, 2.13, 0.71))).toBe(true);
  await expect(page.getByTestId('training-shots')).toContainText('0');

  // Ana menüye dönülür.
  await page.getByRole('button', { name: 'Ana menü' }).click();
  await expect(page.getByTestId('main-menu')).toBeVisible();
});

test('atış rehberi: atış seçilir, Göster önerilen vuruşu oynatır ve sayı olur', async ({
  page,
}) => {
  await start(page, 'training');
  await page.getByTestId('guide-button').click();
  await expect(page.getByRole('dialog', { name: 'Atış rehberi' })).toBeVisible();
  await page.getByTestId('drill-turnike').click();
  await expect(page.getByTestId('drill-card')).toContainText('Turnike');
  await expect(page.getByTestId('drill-card')).toContainText('Önerilen: güç %');

  await page.getByTestId('drill-demo').click();
  await expect(page.getByTestId('status')).toHaveText(/^Toplar hareket ediyor/);
  await page.getByRole('button', { name: 'Sona atla' }).click();
  await expect(page.getByTestId('shot-summary')).toContainText('Sayı!');
  // Demo istatistiğe sayılmaz.
  await expect(page.getByTestId('training-shots')).toContainText('0');

  // Kendi denemesi: önerilen ayarlar kurulu, Vur ile aynı vuruş sayı olur ve sayılır.
  await page.getByRole('button', { name: /Dizilim/ }).click();
  await page.getByRole('button', { name: 'Vur' }).click();
  await page.getByRole('button', { name: 'Sona atla' }).click();
  await expect(page.getByTestId('shot-summary')).toContainText('Sayı!');
  await expect(page.getByTestId('training-points')).toContainText('1');
});

test('dil: İngilizceye geçilir, seçim hatırlanır', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('3 bant karambol · gerçek fizik')).toBeVisible();
  await page.getByTestId('lang-en').click();
  await expect(page.getByText('3-cushion carom · real physics')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.reload();
  await expect(page.getByTestId('lang-en')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('mode-training').click();
  await expect(page.getByTestId('status')).toHaveText('Aim and shoot');
  await page.getByRole('button', { name: 'Shoot' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByTestId('shot-summary')).toContainText(/white: \d+ cushions/);

  await page.getByRole('button', { name: 'Main menu' }).click();
  await page.getByTestId('lang-tr').click();
  await expect(page.getByText('3 bant karambol · gerçek fizik')).toBeVisible();
});

test.describe('telefon (yatay, dokunmatik)', () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

  test('kontroller ekrana sığar, dokunarak nişan alınır ve vurulur', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    // Menü kartları ekrana sığar.
    for (const id of ['mode-training', 'mode-versus', 'mode-online']) {
      await expect(page.getByTestId(id)).toBeInViewport();
    }
    await page.getByTestId('mode-versus').tap();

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
    await expect(page.getByTestId('status')).toHaveText(/^Toplar hareket ediyor/);
    await page.getByRole('button', { name: 'Sona atla' }).tap();
    await expect(page.getByTestId('shot-summary')).toContainText(/Sayı/);
    expect(errors).toEqual([]);
  });

  test('parmakla sürükleyince ıstaka teğet yönde döner, topa uzaklıktan bağımsız', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByTestId('mode-training').tap();
    const canvas = page.getByTestId('table-canvas');
    const angle = page.getByTestId('angle');
    const read = async () => Number((await angle.textContent())?.replace('°', ''));
    const before = await read();
    // Beyaz (0,71; 0,53) topun sağından aşağı: ekranda saat yönü, açı azalır.
    const p = await screenPoint(page, 1.21, 0.528);
    const ev = (x: number, y: number) => ({
      pointerType: 'touch',
      pointerId: 3,
      isPrimary: true,
      clientX: x,
      clientY: y,
    });
    await canvas.dispatchEvent('pointerdown', ev(p.x, p.y));
    for (let i = 1; i <= 10; i++) {
      await canvas.dispatchEvent('pointermove', ev(p.x, p.y + i * 6));
      await page.waitForTimeout(30);
    }
    await canvas.dispatchEvent('pointerup', ev(p.x, p.y + 60));
    const delta = (((((await read()) - before + 540) % 360) + 360) % 360) - 180;
    expect(delta).toBeLessThan(-1);
    expect(delta).toBeGreaterThan(-30);
  });

  test('falso topuna basılı tutunca büyük önizleme görünür', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('mode-training').tap();
    const picker = page.getByTestId('spin-picker');
    const box = await picker.boundingBox();
    if (!box) throw new Error('falso topu yok');
    const at = { x: box.x + box.width * 0.5, y: box.y + box.height * 0.2 };
    const ev = {
      pointerType: 'touch',
      pointerId: 7,
      isPrimary: true,
      clientX: at.x,
      clientY: at.y,
    };
    await picker.dispatchEvent('pointerdown', ev);
    const loupe = page.getByTestId('spin-loupe');
    await expect(loupe).toBeVisible();
    await expect(loupe).toContainText('takip');
    // Önizleme falso topunun üstünde değil: parmak onu kapatmaz.
    const lb = await loupe.boundingBox();
    expect(lb && lb.x > box.x + box.width).toBe(true);
    await picker.dispatchEvent('pointerup', ev);
    await expect(loupe).toHaveCount(0);
    await expect(page.getByTestId('spin-value')).toHaveText('takip');
  });

  test('dikey tutulunca yan çevirme uyarısı gösterilir', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByText('Telefonu yan çevir')).toBeVisible();
  });
});
