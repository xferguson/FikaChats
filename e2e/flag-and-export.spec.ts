import { expect, test } from '@playwright/test';

test('flag a rejected input, then find it under Parser-data', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Start' }).first().click();
  await page.getByLabel('Ditt svar').fill('qwxzy');
  await page.getByRole('button', { name: 'Skicka' }).click();
  const flag = page.getByRole('button', { name: 'Det var rätt!' });
  const box = await flag.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(box?.x).toBeGreaterThanOrEqual(16);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual((viewport?.width ?? 0) - 16);
  await flag.click();
  await expect(page.getByText('Tack, flaggat!')).toBeVisible();

  await page.getByRole('button', { name: 'Inställningar' }).click();
  await page.getByRole('button', { name: 'Parser-data' }).click();
  await expect(page.getByRole('dialog', { name: 'Parser-data' })).toContainText('qwxzy');

  await page.getByRole('button', { name: 'Rensa' }).click();
  await expect(page.getByText('Inga flaggade inmatningar.')).toBeVisible();
});
