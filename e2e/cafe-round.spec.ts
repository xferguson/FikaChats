import { expect, test, type Page } from '@playwright/test';

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

test('play a full café round, then the result persists across reload', async ({ page }) => {
  await page.goto('./?seed=BBBB');
  await expect(page.getByText('Spelade rundor: 0')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).click();

  await page.getByRole('button', { name: 'Meny' }).click();
  await expect(page.getByRole('list', { name: 'Meny' })).toContainText('kr');

  await say(page, 'Hej');
  await say(page, 'Jag vill ha en kanelbulle');
  await say(page, 'Jag betalar med kort');

  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();

  await page.reload();
  await expect(page.getByText('Spelade rundor: 1')).toBeVisible();
});

test('gibberish gets a clarification and the round continues', async ({ page }) => {
  await page.goto('./?seed=BBBB');
  await page.getByRole('button', { name: 'Start' }).click();
  await say(page, 'Hej');
  await say(page, 'qwxzy');
  await expect(page.getByText('qwxzy')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeHidden();
  await say(page, 'Jag vill ha en kanelbulle');
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
});
