import { expect, test } from '@playwright/test';

test('home lists the café plus coming-soon scenarios and the café starts', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Kafé' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Kommer snart' }).first()).toBeDisabled();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await expect(page.getByLabel('Ditt svar')).toBeVisible();
});
