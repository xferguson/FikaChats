import { expect, test, type Page } from '@playwright/test';

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

const start = async (page: Page) => {
  await page.goto('./?seed=PJ&twists=off');
  await page.getByRole('button', { name: 'Start' }).first().click();
  await say(page, 'Hej');
};

test('barista states the total at the pay beat and an in-budget round succeeds', async ({
  page,
}) => {
  await start(page);
  await say(page, 'Jag vill ha en kanelbulle');
  await expect(page.getByRole('list', { name: 'Samtal' })).toContainText(/\d+ kron/);
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
  await expect(page.getByText('Uppdraget är klart.')).toBeVisible();
});

test('an over-budget order shows the task as failed with the reason', async ({ page }) => {
  await start(page);
  await say(page, 'Jag vill ha fem kanelbullar');
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
  await expect(page.getByText('Rundan är slut.')).toBeVisible();
  await expect(page.getByText(/Över budget/)).toBeVisible();
});
