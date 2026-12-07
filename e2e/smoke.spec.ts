import { expect, test } from '@playwright/test';

test('splash page loads with name, message and build info', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle('FikaChats');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('FikaChats');
  await expect(page.getByText(/kommer snart/i)).toBeVisible();
  await expect(page.getByRole('contentinfo')).toContainText(/^v\d+\.\d+\.\d+ · /);
});

test('settings sheet opens and shows version + update check', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Inställningar' }).click();
  const dialog = page.getByRole('dialog', { name: 'Inställningar' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Sök efter uppdatering' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Stäng' }).click();
  await expect(dialog).toBeHidden();
});
