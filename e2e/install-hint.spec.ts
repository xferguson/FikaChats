import { expect, test } from '@playwright/test';

const iosSafari =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

test.describe('iOS Safari', () => {
  test.use({ userAgent: iosSafari });

  test('shows the Share hint, and dismissal persists', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('status')).toContainText('Tryck på Dela → Lägg till på hemskärmen');
    await page.getByRole('button', { name: 'Stäng' }).click();
    await expect(page.getByText('Tryck på Dela')).toHaveCount(0);
    await page.reload();
    await expect(page.getByText('Tryck på Dela')).toHaveCount(0);
  });
});

test.describe('desktop Chrome', () => {
  test.use({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120 Safari/537.36' });

  test('no hint without an install prompt', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByText('Tryck på Dela')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Installera' })).toHaveCount(0);
  });
});

test('Android: captured install prompt shows Installera', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(e, { prompt: () => Promise.resolve() });
    window.dispatchEvent(e);
  });
  await page.getByRole('button', { name: 'Installera' }).click();
  await expect(page.getByRole('button', { name: 'Installera' })).toHaveCount(0);
});
