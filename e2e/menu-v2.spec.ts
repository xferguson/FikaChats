import { expect, test, type Page } from '@playwright/test';

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

// The café menu now carries the full v2 range (espresso, mazarin, ...).
test('order a drink and a bakery item from the larger menu', async ({ page }) => {
  await page.goto('./?seed=PJ&twists=off');
  await page.getByRole('button', { name: 'Start' }).first().click();
  await say(page, 'Hej');

  // Menu questions work for the new items.
  await say(page, 'Vad kostar mazarinen?');
  const conversation = page.getByRole('list', { name: 'Samtal' });
  await expect(conversation).toContainText(/Mazarinen kostar/);

  await say(page, 'Jag vill ha en espresso och en mazarin');
  await expect(conversation).not.toContainText('Förlåt');
  await expect(conversation).toContainText(/espresso/i);
  await expect(conversation).toContainText(/mazarin/i);
});
