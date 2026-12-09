import { expect, test, type Page } from '@playwright/test';

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

const startBakery = async (page: Page, query: string) => {
  await page.goto(`./${query}`);
  const card = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Bageri' }) });
  await card.getByRole('button', { name: 'Start' }).click();
};

test('bakery round with twists off earns 3 stars', async ({ page }) => {
  await startBakery(page, '?twists=off');
  await say(page, 'Hej');
  await say(page, 'Jag vill ha tre kanelbullar och ett formbröd');
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
  await expect(page.getByText('Uppdraget är klart.')).toBeVisible();
  await expect(page.getByRole('img', { name: '3 av 3 stjärnor' })).toBeVisible();
});

test('bakery forced sold-out twist, then a replacement order', async ({ page }) => {
  await startBakery(page, '?twists=out-of-stock');
  await say(page, 'Hej');
  await say(page, 'Jag vill ha tre kanelbullar');
  await expect(page.getByRole('list', { name: 'Samtal' })).toContainText(
    /Tyvärr, kanelbullarna är slut/,
  );
  await say(page, 'Jag vill ha tre kardemummabullar och en limpa');
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
});
