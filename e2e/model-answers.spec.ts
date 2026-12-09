import { expect, test } from '@playwright/test';

test('model answers unlock on the results screen and show filled-in phrasings', async ({
  page,
}) => {
  await page.goto('./?twists=off');
  await page.getByRole('button', { name: 'Start' }).first().click();
  for (const text of ['Hej', 'Jag vill ha en kanelbulle', 'Jag betalar med kort']) {
    await page.getByLabel('Ditt svar').fill(text);
    await page.getByRole('button', { name: 'Skicka' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
  await page.getByRole('button', { name: 'Visa modellsvar' }).click();
  await expect(page.getByRole('heading', { name: 'Beställ' })).toBeVisible();
  await expect(page.locator('.model-answers q', { hasText: 'kanelbulle' }).first()).toBeVisible();
  await expect(page.locator('.model-answers')).not.toContainText('{');
});
